import { json, error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';

const UUID = /^[0-9a-f-]{36}$/;
async function who(locals) {
	const u = await locals.user();
	if (!u) error(401, 'Sign in first');
	return u;
}
export async function GET({ locals, setHeaders }) {
	const u = await who(locals);
	setHeaders({ 'cache-control': 'private, no-store' });
	const rows = await sql`select product_id from wishlist where user_id = ${u.id} order by created_at desc`;
	return json({ ids: rows.map((r) => r.product_id) });
}
export async function PUT({ locals, request }) {
	const u = await who(locals);
	const b = await request.json().catch(() => ({}));
	const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).filter((x) => UUID.test(x)))].slice(0, 100);
	await sql.begin(async (tx) => {
		await tx`delete from wishlist where user_id = ${u.id}`;
		const ok = ids.length ? await tx`select id from products where id = any(${ids})` : [];
		const keep = ids.filter((id) => ok.some((r) => r.id === id));
		for (let i = 0; i < keep.length; i++) await tx`insert into wishlist (user_id, product_id, created_at) values (${u.id}, ${keep[i]}, now() - make_interval(secs => ${i}))`;
	});
	return json({ ok: true });
}
