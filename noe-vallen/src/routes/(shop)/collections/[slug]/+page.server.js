import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { category, list } from '$lib/server/catalog.js';
import { demoPreview, previewCategory } from '$lib/server/demo-preview.js';
import { preferredLanguage } from '$lib/languages.js';
import { localizedRecord } from '$lib/localization.js';

export async function load({ params, url, cookies }) {
	const language = preferredLanguage(cookies.get('nv_language'));
	if (demoPreview()) {
		const d = previewCategory(params.slug, language);
		if (d) return {
			cat: { slug: d.category.slug, title: d.category.title, intro: d.category.intro || d.category.description || '', image: null },
			list: d.list,
			trail: [[d.category.title]],
			seo: { title: d.category.title, description: d.category.intro || '', noindex: false }
		};
	}
	const c = await category(params.slug, language);
	if (!c) error(404, 'Collection not found');
	const res = await list({ category: c }, url.searchParams, 24, language);
	// breadcrumb: the collection's parents; a department (Women, Men) links to its page
	const parentRows = await sql`with recursive a as (select id, slug, title, translations, parent_id, 0 as d from categories where id = ${c.parent_id}
		union all select c.id, c.slug, c.title, c.translations, c.parent_id, a.d + 1 from categories c join a on c.id = a.parent_id) select * from a order by d desc`;
	const up = parentRows.map((row) => localizedRecord(row, language, ['title']));
	const [deptSource] = !c.parent_id ? await sql`select slug, title, translations from pages where slug = ${c.slug} and status = 'published'` : [];
	const deptPage = localizedRecord(deptSource, language, ['title']);
	const trail = up.map((a) => [a.title, a.parent_id ? `/collections/${a.slug}` : `/${a.slug}`]);
	if (deptPage) trail.push([deptPage.title, `/${deptPage.slug}`], ['All pieces']);
	else {
		if (!c.parent_id) trail.push(['Collections', '/collections']);
		trail.push([c.title]);
	}
	const filtered = [...url.searchParams.keys()].length > 0;
	return {
		cat: { slug: c.slug, title: c.title, intro: c.intro || c.description || '', image: c.image },
		list: res,
		trail,
		seo: { title: c.title, description: c.intro || c.description || '', noindex: filtered }
	};
}
