import { json } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';

export async function GET({ url }) {
	const q = '%' + (url.searchParams.get('q') || '').replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const rows = await sql`select id, path, width, height, widths, alt, name from media where (name ilike ${q} or alt ilike ${q}) order by created_at desc limit 120`;
	return json(rows);
}
