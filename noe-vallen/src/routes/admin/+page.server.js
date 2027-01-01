import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { provider } from '$lib/server/payments.js';
import { whatsappNumber } from '$lib/server/whatsapp.js';
import { env } from '$env/dynamic/private';
import { canAccessAdminPath } from '$lib/admin-permissions.js';
import { CURRENCIES } from '$lib/currency.js';
import { convertedSalesTotal } from '$lib/dashboard-sales.js';
import { exchangeRates, CurrencyRatesUnavailable } from '$lib/server/currency.js';

async function optionalAnalytics(query, fallback) {
	try {
		return await query;
	} catch (error) {
		if (error?.code === '42P01' || error?.code === '42703') return fallback;
		throw error;
	}
}

export async function load({ locals, url, parent }) {
	const user = await locals.user();
	const capabilities = {
		orders: canAccessAdminPath(user?.role, '/admin/orders'),
		bespoke: canAccessAdminPath(user?.role, '/admin/bespoke'),
		products: canAccessAdminPath(user?.role, '/admin/products'),
		newsletter: canAccessAdminPath(user?.role, '/admin/letters'),
		visitors: canAccessAdminPath(user?.role, '/admin/visitors')
	};
	const owner = user?.role === 'owner';
	const days = [7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 30;
	const { currency: storeCurrency } = await parent();
	const requestedMode = url.searchParams.get('salesMode');
	const salesMode = ['filter', 'convert'].includes(requestedMode) ? requestedMode : 'original';
	const requestedCurrency = url.searchParams.get('salesCurrency');
	const salesCurrency = CURRENCIES.some((item) => item.code === requestedCurrency)
		? requestedCurrency
		: CURRENCIES.some((item) => item.code === storeCurrency) ? storeCurrency : 'USD';
	const [[all], low, recent, visitors, revenue, daily, goals, monthly, products, categories, countries, sources, funnel, bags, abandoned] = await Promise.all([
		sql`select
			(select count(*)::int from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at >= current_date - (${days} - 1) and paid_at < current_date + 1) as orders,
			(select count(*)::int from products where status = 'active') as products,
			(select count(*)::int from subscribers where status = 'confirmed') as letters,
			(select count(*)::int from bespoke_requests where closed_at is null) as open_requests,
			to_char(current_date, 'YYYY-MM') as month,
			exists (select 1 from settings where key = 'demo') as demo`,
		capabilities.products
			? sql`select p.title, p.id, v.colour, v.size, v.stock - v.reserved as stock from variants v join products p on p.id = v.product_id where p.status = 'active' and v.stock - v.reserved <= 1 order by v.stock - v.reserved, p.title limit 12`
			: Promise.resolve([]),
		capabilities.orders
			? sql`select id, number, email, total, currency, status, created_at from orders where kind = 'shop' order by created_at desc limit 8`
			: Promise.resolve([]),
		capabilities.visitors
			? sql`select count(distinct visitor_id)::int as count from site_visitor_days where visited_on >= current_date - (${days} - 1) and visited_on <= current_date`
			: Promise.resolve([{ count: 0 }]),
		owner ? sql`select currency, sum(total)::bigint as total from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at >= current_date - (${days} - 1) and paid_at < current_date + 1 group by currency order by currency` : Promise.resolve([]),
		owner ? sql`select paid_at::date::text as day, currency, sum(total)::bigint as total from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at >= current_date - (${days} - 1) and paid_at < current_date + 1 group by paid_at::date, currency order by day` : Promise.resolve([]),
		optionalAnalytics(owner ? sql`select month::text, currency, amount from dashboard_goals where month = date_trunc('month', current_date)::date order by currency` : Promise.resolve([]), []),
		owner ? sql`select currency, sum(total)::bigint as total from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at >= date_trunc('month', current_date) and paid_at < date_trunc('month', current_date) + interval '1 month' group by currency` : Promise.resolve([]),
		owner ? sql`select i.title, sum(i.quantity)::int as quantity from order_items i join orders o on o.id = i.order_id where o.kind = 'shop' and o.status in ('paid', 'shipped', 'completed') and o.paid_at >= current_date - (${days} - 1) and o.paid_at < current_date + 1 group by i.title order by quantity desc, i.title limit 5` : Promise.resolve([]),
		owner ? sql`select coalesce(c.title, 'Uncategorised') as name, sum(i.quantity)::int as quantity from order_items i join orders o on o.id = i.order_id left join products p on p.id = i.product_id left join categories c on c.id = p.primary_category_id where o.kind = 'shop' and o.status in ('paid', 'shipped', 'completed') and o.paid_at >= current_date - (${days} - 1) and o.paid_at < current_date + 1 group by c.title order by quantity desc, name limit 5` : Promise.resolve([]),
		optionalAnalytics(capabilities.visitors ? sql`select country, count(distinct visitor_id)::int as visitors from site_visitor_days where visited_on >= current_date - (${days} - 1) and visited_on <= current_date group by country order by visitors desc limit 8` : Promise.resolve([]), []),
		optionalAnalytics(capabilities.visitors ? sql`select source, count(distinct visitor_id)::int as visitors from site_visitor_days where visited_on >= current_date - (${days} - 1) and visited_on <= current_date group by source order by visitors desc` : Promise.resolve([]), []),
		optionalAnalytics(capabilities.visitors ? sql`select event_type, count(distinct visitor_id)::int as visitors from site_funnel_events where occurred_at >= current_date - (${days} - 1) and occurred_at < current_date + 1 group by event_type` : Promise.resolve([]), []),
		optionalAnalytics(owner ? sql`select p.title, v.colour, v.size, b.country, count(*)::int as bags, sum(i.quantity)::int as quantity from site_bag_sessions b join site_bag_items i on i.visitor_id = b.visitor_id join variants v on v.id = i.variant_id join products p on p.id = v.product_id where b.submitted_at is null and b.updated_at <= now() - interval '7 days' and b.expires_at > now() group by p.title, v.colour, v.size, b.country order by bags desc, p.title limit 30` : Promise.resolve([]), []),
		optionalAnalytics(owner ? sql`select count(*)::int as count from site_bag_sessions where submitted_at is null and updated_at <= now() - interval '7 days' and expires_at > now()` : Promise.resolve([{ count: 0 }]), [{ count: 0 }])
	]);
	let salesTotal = null;
	let salesRateDate = null;
	let salesError = null;
	if (owner && salesMode === 'convert' && revenue.length) {
		try {
			const fx = revenue.some((row) => row.currency !== salesCurrency) ? await exchangeRates() : null;
			salesTotal = convertedSalesTotal(revenue, salesCurrency, fx?.rates || {});
			salesRateDate = fx?.asOf || null;
		} catch (error) {
			if (!(error instanceof CurrencyRatesUnavailable) && !(error instanceof RangeError) && !(error instanceof SyntaxError)) throw error;
			console.error('[dashboard sales conversion]', error);
			salesError = 'Conversion is unavailable. Check exchange rates and try again; original amounts remain available.';
		}
	}
	return {
		days, month: all.month, owner, capabilities, low, recent, revenue, daily, goals, monthly, products, categories, countries, sources, funnel, bags,
		salesMode, salesCurrency, salesTotal, salesRateDate, salesError,
		abandoned: Number(abandoned[0]?.count || 0),
		visitors: Number(visitors[0]?.count || 0),
		t: { orders: capabilities.orders ? all.orders : 0, products: capabilities.products ? all.products : 0, letters: capabilities.newsletter ? all.letters : 0, open_requests: capabilities.bespoke ? all.open_requests : 0, demo: owner && all.demo },
		checks: owner || user?.role === 'super_admin' ? {
			payments: !!provider(), whatsapp: !!whatsappNumber(), mail: !!env.SMTP_HOST, site: !!env.PUBLIC_SITE_URL,
			test: /^(test_|sk_test_)/.test(env.MOLLIE_API_KEY || env.STRIPE_SECRET_KEY || '')
		} : null
	};
}

export const actions = {
	goal: async ({ request, locals }) => {
		if ((await locals.user())?.role !== 'owner') return fail(403, { message: 'Only the owner can manage sales goals.' });
		const form = await request.formData();
		const month = String(form.get('month') || '');
		const currency = String(form.get('currency') || '').toUpperCase();
		const amount = String(form.get('amount') || '').trim();
		if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !CURRENCIES.some((item) => item.code === currency)) return fail(422, { message: 'Choose a valid month and currency.' });
		if (!amount) {
			await sql`delete from dashboard_goals where month = ${month + '-01'}::date and currency = ${currency}`;
			return { saved: 'Goal removed.' };
		}
		if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(amount)) return fail(422, { message: 'Enter a positive amount with up to two decimal places.' });
		const minor = Math.round(Number(amount) * 100);
		if (!Number.isSafeInteger(minor) || minor <= 0) return fail(422, { message: 'Enter a positive goal amount.' });
		await sql`insert into dashboard_goals (month, currency, amount) values (${month + '-01'}::date, ${currency}, ${minor})
			on conflict (month, currency) do update set amount = excluded.amount`;
		return { saved: 'Goal saved.' };
	}
};
