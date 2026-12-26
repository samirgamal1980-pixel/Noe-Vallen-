// Pages from the pages table, with their sections filled in.
import { error } from '@sveltejs/kit';
import { sql } from './db.js';
import { prepare } from './sections.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

export async function loadPage(slug, { user } = {}) {
	const staff = user && canAccessAdminPath(user.role, '/admin/pages');
	const [p] = await sql`select * from pages where slug = ${slug} and (status = 'published' or ${!!staff})`;
	if (!p) error(404, 'Page not found');
	const { sections, h1, overlay } = await prepare(p.sections);
	return {
		page: { id: p.id, slug: p.slug, title: p.title, template: p.template, body: p.body, is_demo: p.is_demo, status: p.status },
		sections,
		h1,
		overlay,
		seo: { title: p.seo_title || p.title, description: p.seo_description || '' }
	};
}
