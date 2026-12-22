import { sql } from '$lib/server/db.js';
export async function load({ url }) {
	const done = url.searchParams.get('done') === '1';
	return { done, rows: await sql`select * from contact_messages where handled = ${done} order by created_at desc limit 300` };
}
export const actions = {
	toggle: async ({ request }) => {
		const id = String((await request.formData()).get('id'));
		await sql`update contact_messages set handled = not handled where id = ${id}`;
		return { ok: true };
	},
	delete: async ({ request }) => {
		await sql`delete from contact_messages where id = ${String((await request.formData()).get('id'))}`;
		return { ok: true };
	}
};
