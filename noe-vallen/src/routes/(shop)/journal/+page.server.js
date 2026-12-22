import { sql } from '$lib/server/db.js';
import { prepare } from '$lib/server/sections.js';
import { demoPreview, previewJournal } from '$lib/server/demo-preview.js';

const PER = 12;
export async function load({ url }) {
	if (demoPreview()) return previewJournal();
	const n = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
	const [[pg], [{ total }]] = await Promise.all([
		sql`select title, body, seo_title, seo_description from pages where slug = 'journal' and status = 'published'`,
		sql`select count(*)::int as total from posts where status = 'published' and published_at <= now()`
	]);
	const rows = await sql`select p.slug, p.title, p.excerpt, p.published_at, m.id, m.path, m.width, m.height, m.widths, m.alt
		from posts p left join media m on m.id = p.cover_id where p.status = 'published' and p.published_at <= now()
		order by p.published_at desc limit ${PER} offset ${(n - 1) * PER}`;
	const { sections } = await prepare([{ type: 'newsletter', settings: {} }]);
	return {
		title: pg?.title || 'Journal',
		intro: pg?.body || '',
		posts: rows.map((r) => ({ slug: r.slug, title: r.title, excerpt: r.excerpt, date: r.published_at, cover: r.path ? { id: r.id, path: r.path, width: r.width, height: r.height, widths: r.widths, alt: r.alt } : null })),
		page: n,
		pages: Math.max(1, Math.ceil(total / PER)),
		sections,
		seo: { title: pg?.seo_title || pg?.title || 'Journal', description: pg?.seo_description || '' }
	};
}
