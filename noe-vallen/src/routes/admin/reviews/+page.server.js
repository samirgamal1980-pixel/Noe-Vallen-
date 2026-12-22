import { sql } from '$lib/server/db.js';
export async function load({ url }) {
	const status = url.searchParams.get('status') || 'pending';
	return { status, rows: await sql`select r.*, p.title, p.slug from reviews r join products p on p.id = r.product_id where r.status = ${status} order by r.created_at desc limit 300` };
}
export const actions = {
	set: async ({ request }) => {
		const f = await request.formData();
		const to = String(f.get('to'));
		if (to === 'delete') await sql`delete from reviews where id = ${String(f.get('id'))}`;
		else if (['published', 'hidden', 'pending'].includes(to)) await sql`update reviews set status = ${to} where id = ${String(f.get('id'))}`;
		return { ok: true };
	}
};
