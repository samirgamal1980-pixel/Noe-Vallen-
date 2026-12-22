import { sql } from '$lib/server/db.js';

export async function load({ locals }) {
	const u = await locals.user();
	const orders = await sql`select number, status, total, currency, created_at, kind from orders where user_id = ${u.id} and not (kind = 'bespoke' and status = 'cancelled') order by created_at desc limit 200`;
	return { orders };
}
