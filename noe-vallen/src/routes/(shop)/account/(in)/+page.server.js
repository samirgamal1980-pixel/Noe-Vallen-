import { sql } from '$lib/server/db.js';
import { redirect } from '@sveltejs/kit';

export async function load({ locals }) {
	const u = await locals.user();
	if (!u) redirect(303, '/account/login');
	const [orders, requests] = await Promise.all([
		sql`select number, status, total, currency, created_at, kind from orders where user_id = ${u.id} and not (kind = 'bespoke' and status = 'cancelled') order by created_at desc limit 3`,
		sql`select ref, status, created_at from bespoke_requests where user_id = ${u.id} or lower(email) = ${u.email.toLowerCase()} order by created_at desc limit 3`
	]);
	return { orders, requests };
}
