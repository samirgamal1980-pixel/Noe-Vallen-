import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { str, refresh } from '$lib/server/admin.js';
import { slugify } from '$lib/util.js';

export async function load({ params }) {
	const all = await sql`select id, title from categories where id::text <> ${params.id} order by title`;
	if (params.id === 'new') return { c: { id: null, title: '', slug: '', parent_id: null, kind: 'category', intro: '', sort: 0, image: null }, all };
	const [c] = await sql`select c.*, case when m.id is null then null else json_build_object('id', m.id, 'path', m.path, 'width', m.width, 'height', m.height, 'widths', m.widths, 'alt', m.alt) end as image
		from categories c left join media m on m.id = c.image_id where c.id = ${params.id}`.catch(() => []);
	if (!c) error(404, 'Collection not found');
	return { c, all };
}
export const actions = {
	save: async ({ request, params }) => {
		const f = await request.formData();
		const title = str(f, 'title', 120);
		if (!title) return fail(422, { message: 'Give the collection a name.' });
		const slug = slugify(str(f, 'slug', 80) || title);
		const parent = /^[0-9a-f-]{36}$/.test(str(f, 'parent')) ? str(f, 'parent') : null;
		const kind = ['department', 'category', 'collection'].includes(str(f, 'kind')) ? str(f, 'kind') : 'category';
		let image = null;
		try {
			image = JSON.parse(String(f.get('image') || 'null'))?.id || null;
		} catch {}
		const v = {
			title, slug, parent, kind, intro: str(f, 'intro', 1000) || null, sort: parseInt(f.get('sort'), 10) || 0,
			translations: { ar: { title: str(f, 'ar_title', 120), intro: str(f, 'ar_intro', 1000), description: str(f, 'ar_description', 4000) } }
		};
		try {
			if (params.id === 'new') {
				const [c] = await sql`insert into categories (title, slug, parent_id, kind, intro, sort, image_id, translations) values (${v.title}, ${v.slug}, ${v.parent}, ${v.kind}, ${v.intro}, ${v.sort}, ${image}, ${sql.json(v.translations)}) returning id`;
				refresh();
				redirect(303, `/admin/collections/${c.id}?saved=1`);
			}
			if (parent) {
				const [loop] = await sql`with recursive up as (select id, parent_id from categories where id = ${parent} union all select c.id, c.parent_id from categories c join up on c.id = up.parent_id) select 1 from up where id = ${params.id}`;
				if (loop) return fail(422, { message: 'A collection cannot sit inside itself.' });
			}
			await sql`update categories set title = ${v.title}, slug = ${v.slug}, parent_id = ${v.parent}, kind = ${v.kind}, intro = ${v.intro}, sort = ${v.sort}, image_id = ${image}, translations = ${sql.json(v.translations)} where id = ${params.id}`;
		} catch (e) {
			if (e.code === '23505') return fail(422, { message: 'Another collection already uses this address.' });
			throw e;
		}
		refresh();
		return { saved: true };
	},
	delete: async ({ params }) => {
		await sql`update categories set parent_id = (select parent_id from categories where id = ${params.id}) where parent_id = ${params.id}`;
		await sql`delete from categories where id = ${params.id}`;
		refresh();
		redirect(303, '/admin/collections');
	}
};
