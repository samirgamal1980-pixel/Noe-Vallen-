import { sql } from '$lib/server/db.js';

export async function load({ url }) {
	const status = url.searchParams.get('status') || 'open';
	const q = (url.searchParams.get('q') || '').trim();
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const n = parseInt(q.replace(/\D/g, ''), 10) || 0;
	const rows = await sql`select o.id, o.number, o.kind, o.email, o.status, o.total, o.currency, o.created_at, o.shipping_address->>'name' as name,
			(select coalesce(sum(quantity), 0)::int from order_items i where i.order_id = o.id) as pieces
		from orders o
		where (${status} = 'all' or (${status} = 'open' and o.status = 'paid') or o.status = ${status})
		and (${q} = '' or o.email ilike ${like} or o.shipping_address->>'name' ilike ${like} or o.number = ${n})
		order by o.created_at desc limit 300`;
	const counts = await sql`select status, count(*)::int as n from orders group by status`;
	return { rows, status, q, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) };
}
