import { sql } from '$lib/server/db.js';
import { provider } from '$lib/server/payments.js';
import { whatsappNumber } from '$lib/server/whatsapp.js';
import { env } from '$env/dynamic/private';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

export async function load({ locals }) {
	const user = await locals.user();
	const capabilities = {
		orders: canAccessAdminPath(user?.role, '/admin/orders'),
		bespoke: canAccessAdminPath(user?.role, '/admin/bespoke'),
		products: canAccessAdminPath(user?.role, '/admin/products'),
		newsletter: canAccessAdminPath(user?.role, '/admin/letters'),
		visitors: canAccessAdminPath(user?.role, '/admin/visitors')
	};
	const owner = user?.role === 'owner';
	const canSeeChecks = owner || user?.role === 'super_admin';
	const [[all], low, recent, visitors] = await Promise.all([
		sql`select
			(select coalesce(sum(total), 0)::int from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at > now() - interval '30 days') as revenue,
			(select count(*)::int from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at > now() - interval '30 days') as orders,
			(select count(*)::int from products where status = 'active') as products,
			(select count(*)::int from subscribers where status = 'confirmed') as letters,
			(select count(*)::int from bespoke_requests where closed_at is null) as open_requests,
			exists (select 1 from settings where key = 'demo') as demo`,
		capabilities.products
			? sql`select p.title, p.id, v.colour, v.size, v.stock - v.reserved as stock from variants v join products p on p.id = v.product_id where p.status = 'active' and v.stock - v.reserved <= 1 order by v.stock - v.reserved, p.title limit 12`
			: Promise.resolve([]),
		capabilities.orders
			? sql`select id, number, email, total, currency, status, created_at from orders where kind = 'shop' and status <> 'pending' order by created_at desc limit 8`
			: Promise.resolve([]),
		capabilities.visitors
			? sql`select count(distinct visitor_id)::int as count from site_visitor_days where visited_on >= current_date - interval '29 days' and visited_on <= current_date`
			: Promise.resolve([{ count: 0 }])
	]);
	const t = {
		revenue: owner ? all.revenue : 0,
		orders: capabilities.orders ? all.orders : 0,
		products: capabilities.products ? all.products : 0,
		letters: capabilities.newsletter ? all.letters : 0,
		open_requests: capabilities.bespoke ? all.open_requests : 0,
		demo: owner && all.demo
	};
	return {
		t, low, recent, owner, capabilities, visitors: Number(visitors[0]?.count || 0),
		checks: canSeeChecks ? {
			payments: !!provider(),
			whatsapp: !!whatsappNumber(),
			mail: !!env.SMTP_HOST,
			site: !!env.PUBLIC_SITE_URL,
			test: String(env.MOLLIE_API_KEY || env.STRIPE_SECRET_KEY || '').match(/^(test_|sk_test_)/) ? true : false
		} : null
	};
}
