import { sql } from '$lib/server/db.js';
export async function load() {
	const [rows, [n]] = await Promise.all([
		sql`select email, status, source, created_at, confirmed_at from subscribers order by created_at desc limit 500`,
		sql`select count(*) filter (where status = 'confirmed')::int as confirmed, count(*) filter (where status = 'pending')::int as pending, count(*) filter (where status = 'unsubscribed')::int as gone from subscribers`
	]);
	return { rows, n };
}
