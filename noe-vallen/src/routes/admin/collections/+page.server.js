import { sql } from '$lib/server/db.js';

export async function load() {
	const rows = await sql`with recursive t as (select id, slug, title, parent_id, kind, is_demo, sort, title::text as label, lpad(sort::text, 5, '0') || title as path from categories where parent_id is null
		union all select c.id, c.slug, c.title, c.parent_id, c.kind, c.is_demo, c.sort, t.label || ' › ' || c.title, t.path || '/' || lpad(c.sort::text, 5, '0') || c.title from categories c join t on c.parent_id = t.id)
		select t.*, (select count(*)::int from product_categories pc join products p on p.id = pc.product_id where pc.category_id = t.id and p.status = 'active') as n from t order by path`;
	return { rows };
}
