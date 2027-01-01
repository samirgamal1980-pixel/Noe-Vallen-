import { sql } from '$lib/server/db.js';
import { isHiddenPath, visiblePage, visiblePost } from '$lib/server/storefront-visibility.js';
import { list } from '$lib/server/catalog.js';
import { localizedRecord } from '$lib/localization.js';
import { preferredLanguage } from '$lib/languages.js';

export async function load({ url, cookies }) {
	const language = preferredLanguage(cookies.get('nv_language'));
	const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
	const res = await list({ q }, url.searchParams, 24, language);
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const reads = q.length > 1
		? (await sql`(select 'journal/' || slug as path, title, translations from posts p where status = 'published' and published_at <= now() and ${visiblePost()}
				and (title ilike ${like} or excerpt ilike ${like} or body ilike ${like} or translations #>> '{ar,title}' ilike ${like} or translations #>> '{ar,excerpt}' ilike ${like} or translations #>> '{ar,body}' ilike ${like}) limit 6)
			union all (select slug as path, title, translations from pages p where status = 'published' and slug <> 'home' and ${visiblePage()}
				and (title ilike ${like} or body ilike ${like} or translations #>> '{ar,title}' ilike ${like} or translations #>> '{ar,body}' ilike ${like}) limit 6)`)
			.map((row) => ({ ...row, ...localizedRecord(row, language, ['title']) }))
		: [];
	const visibility = await Promise.all(reads.map((row) => isHiddenPath('/' + row.path)));
	return { q, list: res, 	reads: reads.filter((_, index) => !visibility[index]), seo: { title: q ? `Search: ${q}` : 'Search', noindex: true } };
}
