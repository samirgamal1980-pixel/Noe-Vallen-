import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { cleanHtml, str } from '$lib/server/admin.js';
import { slugify } from '$lib/util.js';

export async function load({ params }) {
	if (params.id === 'new') return { p: { id: null, title: '', slug: '', excerpt: '', body: '', status: 'draft', published_at: new Date().toISOString().slice(0, 10), cover: null } };
	const [p] = await sql`select p.*, to_char(p.published_at, 'YYYY-MM-DD') as day, case when m.id is null then null else json_build_object('id', m.id, 'path', m.path, 'width', m.width, 'height', m.height, 'widths', m.widths, 'alt', m.alt) end as cover
		from posts p left join media m on m.id = p.cover_id where p.id = ${params.id}`.catch(() => []);
	if (!p) error(404, 'Story not found');
	return { p: { ...p, published_at: p.day } };
}
export const actions = {
	save: async ({ request, params }) => {
		const f = await request.formData();
		const title = str(f, 'title', 200);
		if (!title) return fail(422, { message: 'Give the story a title.' });
		let cover = null;
		try {
			cover = JSON.parse(String(f.get('cover') || 'null'))?.id || null;
		} catch {}
		const day = /^\d{4}-\d\d-\d\d$/.test(str(f, 'day')) ? str(f, 'day') : new Date().toISOString().slice(0, 10);
		const v = {
			title, slug: slugify(str(f, 'slug', 100) || title), excerpt: str(f, 'excerpt', 600), body: cleanHtml(str(f, 'body', 200000)),
			status: f.get('status') === 'published' ? 'published' : 'draft', at: day + 'T09:00:00Z',
			translations: { ar: { title: str(f, 'ar_title', 200), excerpt: str(f, 'ar_excerpt', 600), body: cleanHtml(str(f, 'ar_body', 200000)) } }
		};
		try {
			if (params.id === 'new') {
				const [p] = await sql`insert into posts (title, slug, excerpt, body, status, published_at, cover_id, translations) values (${v.title}, ${v.slug}, ${v.excerpt}, ${v.body}, ${v.status}, ${v.at}, ${cover}, ${sql.json(v.translations)}) returning id`;
				redirect(303, `/admin/journal/${p.id}?saved=1`);
			}
			await sql`update posts set title = ${v.title}, slug = ${v.slug}, excerpt = ${v.excerpt}, body = ${v.body}, status = ${v.status}, published_at = ${v.at}, cover_id = ${cover}, translations = ${sql.json(v.translations)} where id = ${params.id}`;
		} catch (e) {
			if (e.code === '23505') return fail(422, { message: 'Another story already uses this address.' });
			throw e;
		}
		return { saved: true };
	},
	delete: async ({ params }) => {
		await sql`delete from posts where id = ${params.id}`;
		redirect(303, '/admin/journal');
	}
};
