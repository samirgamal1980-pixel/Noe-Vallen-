import { sql } from '$lib/server/db.js';

export async function load({ url }) {
	const q = url.searchParams.get('q') || '';
	const status = url.searchParams.get('status') || '';
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const rows = await sql`select p.id, p.slug, p.title, p.status, p.price, p.is_demo,
			(select coalesce(sum(stock - reserved), 0)::int from variants v where v.product_id = p.id) as stock,
			(select count(*)::int from variants v where v.product_id = p.id) as variants,
			(select json_build_object('path', m.path, 'widths', m.widths, 'width', m.width) from product_images pi join media m on m.id = pi.media_id where pi.product_id = p.id order by pi.sort limit 1) as image
		from products p where (${q} = '' or p.title ilike ${like} or exists (select 1 from variants v where v.product_id = p.id and v.sku ilike ${like}))
		and (${status} = '' or p.status = ${status}) order by p.sort, p.created_at desc limit 500`;
	return { rows, q, status };
}
