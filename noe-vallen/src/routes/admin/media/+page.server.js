import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { deleteImage } from '$lib/server/images.js';

export async function load() {
	return { rows: await sql`select id, path, width, height, widths, alt, name, is_demo, created_at from media order by created_at desc limit 400` };
}
export const actions = {
	alt: async ({ request }) => {
		const f = await request.formData();
		await sql`update media set alt = ${String(f.get('alt') || '').slice(0, 300)} where id = ${String(f.get('id'))}`;
		return { saved: true };
	},
	delete: async ({ request }) => {
		const id = String((await request.formData()).get('id'));
		const [{ t }] = await sql`select coalesce(string_agg(sections::text, ' '), '') || coalesce((select string_agg(value::text, ' ') from settings), '') as t from pages`;
		const [u] = await sql`select (exists (select 1 from product_images where media_id = ${id}) or exists (select 1 from categories where image_id = ${id}) or exists (select 1 from posts where cover_id = ${id})) as used`;
		if (u.used || t.includes(id)) return fail(409, { message: 'This photograph is in use on a product, collection, story, page or menu. Remove it there first.' });
		await deleteImage(id);
		return { deleted: true };
	}
};
