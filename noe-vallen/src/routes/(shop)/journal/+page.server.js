import { sql } from '$lib/server/db.js';
import { prepare } from '$lib/server/sections.js';
import { demoPreview, previewJournal } from '$lib/server/demo-preview.js';
import { localizedRecord } from '$lib/localization.js';
import { preferredLanguage } from '$lib/languages.js';
import { visiblePost } from '$lib/server/storefront-visibility.js';

const PER = 12;
export async function load({ url, cookies }) {
	const language = preferredLanguage(cookies.get('nv_language'));
	if (demoPreview()) return previewJournal(language);
	const n = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
	const [[pg], [{ total }]] = await Promise.all([
		sql`select title, body, seo_title, seo_description, translations from pages where slug = 'journal' and status = 'published'`,
		sql`select count(*)::int as total from posts p where status = 'published' and published_at <= now() and ${visiblePost()}`
	]);
	const rows = await sql`select p.slug, p.title, p.excerpt, p.published_at, p.translations, m.id, m.path, m.width, m.height, m.widths, m.alt
		from posts p left join media m on m.id = p.cover_id where p.status = 'published' and p.published_at <= now() and ${visiblePost()}
		order by p.published_at desc limit ${PER} offset ${(n - 1) * PER}`;
	const page = localizedRecord(pg, language, ['title', 'body', 'seo_title', 'seo_description']);
	const { sections } = await prepare([{ type: 'newsletter', settings: {} }], { language });
	return {
		title: page?.title || 'Journal',
		intro: page?.body || '',
		posts: rows.map((row) => {
			const r = localizedRecord(row, language, ['title', 'excerpt']);
			return { slug: r.slug, title: r.title, excerpt: r.excerpt, date: r.published_at, cover: r.path ? { id: r.id, path: r.path, width: r.width, height: r.height, widths: r.widths, alt: r.alt } : null };
		}),
		page: n,
		pages: Math.max(1, Math.ceil(total / PER)),
		sections,
		seo: { title: page?.seo_title || page?.title || 'Journal', description: page?.seo_description || '' }
	};
}
