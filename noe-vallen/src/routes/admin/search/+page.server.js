import { sql } from '$lib/server/db.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

export async function load({ url, locals }) {
	const user = await locals.user();
	const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
	if (q.length < 2) return { q, groups: [] };
	const like = `%${q.replace(/[%_\\]/g, (character) => '\\' + character)}%`;
	const can = (path) => canAccessAdminPath(user?.role, `/admin/${path}`);
	const [orders, customers, products, bespoke, pages, posts] = await Promise.all([
		can('orders') ? sql`select id, number, email, status from orders where email ilike ${like} or shipping_address->>'name' ilike ${like} or number::text ilike ${like} order by created_at desc limit 10` : [],
		can('customers') ? sql`select email, max(name) as name from (
			select lower(email) as email, full_name as name from profiles where role = 'customer' and email <> ''
			union all select lower(email), shipping_address->>'name' from orders where kind = 'shop' and email <> ''
		) c where email ilike ${like} or coalesce(name, '') ilike ${like} group by email order by email limit 10` : [],
		can('products') ? sql`select p.id, p.title, p.status from products p where p.title ilike ${like} or p.slug ilike ${like} or exists (select 1 from variants v where v.product_id = p.id and v.sku ilike ${like}) order by p.title limit 10` : [],
		can('bespoke') ? sql`select id, ref, name, status from bespoke_requests where ref ilike ${like} or name ilike ${like} or email ilike ${like} order by created_at desc limit 10` : [],
		can('pages') ? sql`select id, title, status from pages where title ilike ${like} or slug ilike ${like} order by title limit 10` : [],
		can('journal') ? sql`select id, title, status from posts where title ilike ${like} or slug ilike ${like} order by title limit 10` : []
	]);
	const groups = [
		{ title: 'Orders', rows: orders.map((o) => ({ href: `/admin/orders/${o.id}`, title: `Order ${o.number}`, detail: `${o.email} · ${o.status}` })) },
		{ title: 'Customers', rows: customers.map((c) => ({ href: `/admin/customers?q=${encodeURIComponent(c.email)}`, title: c.email, detail: c.name || '' })) },
		{ title: 'Products', rows: products.map((p) => ({ href: `/admin/products/${p.id}`, title: p.title, detail: p.status })) },
		{ title: 'Bespoke', rows: bespoke.map((r) => ({ href: `/admin/bespoke/${r.id}`, title: `${r.ref} · ${r.name}`, detail: r.status })) },
		{ title: 'Pages', rows: pages.map((p) => ({ href: `/admin/pages/${p.id}`, title: p.title, detail: p.status })) },
		{ title: 'Journal', rows: posts.map((p) => ({ href: `/admin/journal/${p.id}`, title: p.title, detail: p.status })) }
	].filter((group) => group.rows.length);
	return { q, groups };
}
