import { sql } from '$lib/server/db.js';
export async function load() {
	return { rows: await sql`select id, slug, title, status, published_at, is_demo from posts order by published_at desc` };
}
