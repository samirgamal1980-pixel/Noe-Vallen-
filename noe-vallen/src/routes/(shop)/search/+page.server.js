import { sql } from '$lib/server/db.js';
import { list } from '$lib/server/catalog.js';

export async function load({ url }) {
	const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
	const res = await list({ q }, url.searchParams);
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const reads = q.length > 1
		? await sql`(select 'journal/' || slug as path, title from posts where status = 'published' and published_at <= now() and (title ilike ${like} or excerpt ilike ${like} or body ilike ${like}) limit 6)
			union all (select slug as path, title from pages where status = 'published' and slug <> 'home' and (title ilike ${like} or body ilike ${like}) limit 6)`
		: [];
	return { q, list: res, reads, seo: { title: q ? `Search: ${q}` : 'Search', noindex: true } };
}
