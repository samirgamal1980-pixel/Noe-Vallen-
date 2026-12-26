import { sql } from '$lib/server/db.js';
import { provider } from '$lib/server/payments.js';
import { whatsappNumber } from '$lib/server/whatsapp.js';
import { env } from '$env/dynamic/private';

export async function load({ locals }) {
	const user = await locals.user();
	const [[t], low, recent, visitors] = await Promise.all([
		sql`select
			(select coalesce(sum(total), 0)::int from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at > now() - interval '30 days') as revenue,
			(select count(*)::int from orders where kind = 'shop' and status in ('paid', 'shipped', 'completed') and paid_at > now() - interval '30 days') as orders,
			(select count(*)::int from products where status = 'active') as products,
			(select count(*)::int from subscribers where status = 'confirmed') as letters,
			(select count(*)::int from bespoke_requests where closed_at is null) as open_requests,
			exists (select 1 from settings where key = 'demo') as demo`,
		sql`select p.title, p.id, v.colour, v.size, v.stock - v.reserved as stock from variants v join products p on p.id = v.product_id where p.status = 'active' and v.stock - v.reserved <= 1 order by v.stock - v.reserved, p.title limit 12`,
		sql`select id, number, email, total, currency, status, created_at from orders where kind = 'shop' and status <> 'pending' order by created_at desc limit 8`,
		user?.role === 'owner'
			? sql`select count(distinct visitor_id)::int as count from site_visitor_days where visited_on >= current_date - interval '29 days' and visited_on <= current_date`
			: Promise.resolve([{ count: 0 }])
	]);
	return {
		t, low, recent, owner: user?.role === 'owner', visitors: Number(visitors[0]?.count || 0),
		checks: {
			payments: !!provider(),
			whatsapp: !!whatsappNumber(),
			mail: !!env.SMTP_HOST,
			site: !!env.PUBLIC_SITE_URL,
			test: String(env.MOLLIE_API_KEY || env.STRIPE_SECRET_KEY || '').match(/^(test_|sk_test_)/) ? true : false
		}
	};
}
