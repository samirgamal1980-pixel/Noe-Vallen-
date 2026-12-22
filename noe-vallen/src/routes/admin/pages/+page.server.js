import { sql } from '$lib/server/db.js';

export async function load() {
	return { pages: await sql`select id, slug, title, template, status, is_demo, updated_at from pages order by slug = 'home' desc, title` };
}
