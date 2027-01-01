// Pages from the pages table, with their sections filled in.
import { error } from '@sveltejs/kit';
import { sql } from './db.js';
import { prepare } from './sections.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';
import { applySectionTranslations, localizedRecord } from '$lib/localization.js';
import { visiblePage } from './storefront-visibility.js';

export async function loadPage(slug, { user, language = 'en' } = {}) {
	const staff = user && canAccessAdminPath(user.role, '/admin/pages');
	const [p] = await sql`select p.* from pages p where p.slug = ${slug} and (p.status = 'published' or ${!!staff}) and ${visiblePage()}`;
	if (!p) error(404, 'Page not found');
	const localized = localizedRecord(p, language, ['title', 'body', 'seo_title', 'seo_description']);
	const translatedSections = language === 'ar' ? p.translations?.ar?.sections : null;
	const { sections, h1, overlay } = await prepare(applySectionTranslations(p.sections, translatedSections), { language });
	return {
		page: { id: p.id, slug: p.slug, title: localized.title, template: p.template, body: localized.body, is_demo: p.is_demo, status: p.status },
		sections,
		h1,
		overlay,
		seo: { title: localized.seo_title || localized.title, description: localized.seo_description || '' }
	};
}
