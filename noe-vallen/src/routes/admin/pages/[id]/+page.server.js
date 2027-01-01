import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { cleanHtml, str, refresh } from '$lib/server/admin.js';
import { cleanSections } from '$lib/server/admin-sections.js';
import { invalidBlockLink } from '$lib/sections/schema.js';
import { sectionTranslationValues } from '$lib/localization.js';
import { slugify } from '$lib/util.js';
import { visibilityEnabled } from '$lib/server/storefront-visibility.js';

const RESERVED = new Set(['admin', 'account', 'api', 'auth', 'bag', 'checkout', 'collections', 'forms', 'journal', 'newsletter', 'order', 'products', 'search', 'sitemap.xml', 'robots.txt']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function hierarchyAvailable() {
	const [row] = await sql`select exists (
		select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pages' and column_name = 'parent_id'
	) as available`;
	return !!row?.available;
}

export async function load({ params }) {
	const [cats, hierarchy] = await Promise.all([
		sql`with recursive t as (select id, slug, title, parent_id, title::text as label from categories where parent_id is null
			union all select c.id, c.slug, c.title, c.parent_id, t.label || ' › ' || c.title from categories c join t on c.parent_id = t.id) select slug, label from t order by label`,
		hierarchyAvailable()
	]);
	const parents = hierarchy ? await sql`select id, title, slug from pages order by title` : [];
	if (params.id === 'new') return { page: { id: null, slug: '', title: '', template: 'sections', sections: [], body: '', status: 'draft', seo_title: '', seo_description: '' }, cats, hierarchy, parents, visibilityEnabled: visibilityEnabled() };
	const [p] = await sql`select * from pages where id = ${params.id}`.catch(() => []);
	if (!p) error(404, 'Page not found');
	return { page: p, cats, hierarchy, parents, visibilityEnabled: visibilityEnabled() };
}

export const actions = {
	save: async ({ request, params }) => {
		const f = await request.formData();
		const v = {
			title: str(f, 'title', 200), slug: slugify(str(f, 'slug', 80)), template: str(f, 'template', 20), status: f.get('status') === 'draft' ? 'draft' : 'published',
			body: cleanHtml(str(f, 'body', 200000)), seo_title: str(f, 'seo_title', 200) || null, seo_description: str(f, 'seo_description', 400) || null
		};
		let sections;
		let translatedSections;
		try {
			sections = cleanSections(JSON.parse(String(f.get('sections') || '[]')));
			translatedSections = cleanSections(JSON.parse(String(f.get('ar_sections') || '[]')));
		} catch {
			return fail(422, { message: 'The sections or Arabic translations could not be read. Reload the page and try again.' });
		}
		if (invalidBlockLink(sections)) return fail(422, { message: 'A custom block has an invalid button link. Use a site path, web address, email, telephone link or # anchor.' });
		const translations = { ar: {
			title: str(f, 'ar_title', 200), body: cleanHtml(str(f, 'ar_body', 200000)),
			seo_title: str(f, 'ar_seo_title', 200), seo_description: str(f, 'ar_seo_description', 400),
			sections: sectionTranslationValues(sections, translatedSections)
		} };
		if (!v.title) return fail(422, { message: 'Give the page a title.' });
		if (!['sections', 'care', 'legal', 'plain'].includes(v.template)) v.template = 'sections';
		if (params.id === 'new' && !v.slug) v.slug = slugify(v.title);
		if (!v.slug || RESERVED.has(v.slug)) return fail(422, { message: 'Choose another address: this one is taken by the shop.' });
		const changeParent = f.has('parent_id');
		const parentId = String(f.get('parent_id') || '');
		if (changeParent && parentId && !UUID.test(parentId)) return fail(422, { message: 'Choose a valid parent page.' });
		if (changeParent && !await hierarchyAvailable()) return fail(503, { message: 'Page hierarchy is not available until its database migration is applied.' });
		try {
			const id = await sql.begin(async (tx) => {
				let id = params.id;
				if (id === 'new') {
					const [p] = await tx`insert into pages (slug, title, template, sections, body, status, seo_title, seo_description, translations) values (${v.slug}, ${v.title}, ${v.template}, ${tx.json(sections)}, ${v.body}, ${v.status}, ${v.seo_title}, ${v.seo_description}, ${tx.json(translations)}) returning id`;
					id = p.id;
				} else {
					await tx`update pages set slug = ${v.slug}, title = ${v.title}, template = ${v.template}, sections = ${tx.json(sections)}, body = ${v.body}, status = ${v.status},
						seo_title = ${v.seo_title}, seo_description = ${v.seo_description}, translations = ${tx.json(translations)}, updated_at = now() where id = ${id}`;
				}
				if (changeParent) await tx`update pages set parent_id = ${parentId || null}::uuid where id = ${id}::uuid`;
				return id;
			});
			if (params.id === 'new') {
				refresh();
				redirect(303, `/admin/pages/${id}?saved=1`);
			}
		} catch (e) {
			if (e.code === '23505') return fail(422, { message: 'Another page already uses this address.' });
			if (e.code === '23514' && e.message?.includes('A page cannot be its own ancestor')) return fail(422, { message: 'A page cannot be its own parent or a descendant of itself.' });
			if (e.code === '23503' && (e.constraint_name === 'pages_parent_id_fkey' || e.constraint === 'pages_parent_id_fkey')) return fail(422, { message: 'That parent page no longer exists.' });
			throw e;
		}
		refresh();
		return { saved: true };
	},
	delete: async ({ params }) => {
		const [p] = await sql`select slug from pages where id = ${params.id}`;
		if (p?.slug === 'home') return fail(422, { message: 'The home page cannot be deleted.' });
		await sql`delete from pages where id = ${params.id}`;
		refresh();
		redirect(303, '/admin/pages');
	}
};
