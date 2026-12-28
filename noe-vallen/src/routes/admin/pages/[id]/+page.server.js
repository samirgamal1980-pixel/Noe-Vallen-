import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { cleanHtml, str, refresh } from '$lib/server/admin.js';
import { SECTIONS } from '$lib/sections/schema.js';
import { sectionTranslationValues } from '$lib/localization.js';
import { slugify } from '$lib/util.js';

const RESERVED = new Set(['admin', 'account', 'api', 'auth', 'bag', 'checkout', 'collections', 'forms', 'journal', 'newsletter', 'order', 'products', 'search', 'sitemap.xml', 'robots.txt']);

export async function load({ params }) {
	const cats = await sql`with recursive t as (select id, slug, title, parent_id, title::text as label from categories where parent_id is null
		union all select c.id, c.slug, c.title, c.parent_id, t.label || ' › ' || c.title from categories c join t on c.parent_id = t.id) select slug, label from t order by label`;
	if (params.id === 'new') return { page: { id: null, slug: '', title: '', template: 'sections', sections: [], body: '', status: 'draft', seo_title: '', seo_description: '' }, cats };
	const [p] = await sql`select * from pages where id = ${params.id}`.catch(() => []);
	if (!p) error(404, 'Page not found');
	return { page: p, cats };
}

/** Clean every rich-text setting of a section. */
function cleanSections(list) {
	return (Array.isArray(list) ? list : []).filter((s) => SECTIONS[s.type]).map((s) => {
		const def = SECTIONS[s.type];
		const fix = (fields, obj) => {
			const o = {};
			for (const [k, f] of Object.entries(fields)) {
				let v = obj?.[k];
				if (f.type === 'rich') v = cleanHtml(v);
				else if (f.type === 'number') v = Number(v) || f.default || 0;
				else if (f.type === 'bool') v = !!v;
				else if (f.type === 'image') v = v?.path ? { id: v.id, path: v.path, width: v.width, height: v.height, widths: v.widths, alt: v.alt || '' } : null;
				else v = v == null ? '' : String(v).slice(0, 4000);
				o[k] = v;
			}
			return o;
		};
		return { id: String(s.id || '').slice(0, 20), type: s.type, settings: fix(def.fields, s.settings), items: def.item ? (s.items || []).slice(0, 40).map((i) => fix(def.item.fields, i)) : [] };
	});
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
		const translations = { ar: {
			title: str(f, 'ar_title', 200), body: cleanHtml(str(f, 'ar_body', 200000)),
			seo_title: str(f, 'ar_seo_title', 200), seo_description: str(f, 'ar_seo_description', 400),
			sections: sectionTranslationValues(sections, translatedSections)
		} };
		if (!v.title) return fail(422, { message: 'Give the page a title.' });
		if (!['sections', 'care', 'legal', 'plain'].includes(v.template)) v.template = 'sections';
		if (params.id === 'new' && !v.slug) v.slug = slugify(v.title);
		if (!v.slug || RESERVED.has(v.slug)) return fail(422, { message: 'Choose another address: this one is taken by the shop.' });
		try {
			if (params.id === 'new') {
				const [p] = await sql`insert into pages (slug, title, template, sections, body, status, seo_title, seo_description, translations) values (${v.slug}, ${v.title}, ${v.template}, ${sql.json(sections)}, ${v.body}, ${v.status}, ${v.seo_title}, ${v.seo_description}, ${sql.json(translations)}) returning id`;
				refresh();
				redirect(303, `/admin/pages/${p.id}?saved=1`);
			}
			await sql`update pages set slug = ${v.slug}, title = ${v.title}, template = ${v.template}, sections = ${sql.json(sections)}, body = ${v.body}, status = ${v.status},
				seo_title = ${v.seo_title}, seo_description = ${v.seo_description}, translations = ${sql.json(translations)}, updated_at = now() where id = ${params.id}`;
		} catch (e) {
			if (e.code === '23505') return fail(422, { message: 'Another page already uses this address.' });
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
