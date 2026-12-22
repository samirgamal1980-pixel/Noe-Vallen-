import { sql } from '$lib/server/db.js';
import { STATUSES } from '$lib/server/settings.js';

export async function load({ url }) {
	const status = url.searchParams.get('status') || 'open';
	const q = (url.searchParams.get('q') || '').trim();
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const rows = await sql`select id, ref, status, name, email, occasion, event_date, created_at, (select count(*)::int from bespoke_images i where i.request_id = r.id) as images
		from bespoke_requests r
		where (${status} = 'all' or (${status} = 'open' and closed_at is null) or status = ${status})
		and (${q} = '' or name ilike ${like} or email ilike ${like} or ref ilike ${like})
		order by created_at desc limit 300`;
	const counts = await sql`select status, count(*)::int as n from bespoke_requests group by status`;
	return { rows, status, q, statuses: STATUSES, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) };
}
