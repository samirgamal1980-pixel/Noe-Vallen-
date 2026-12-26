import { randomUUID } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';

const COOKIE = 'nv_analytics_visitor';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function checkOrigin(request, url) {
	if (request.headers.get('origin') !== url.origin) error(403, 'Analytics requests must come from this website.');
}

function visitorId(cookies, url) {
	let id = cookies.get(COOKIE);
	if (!UUID.test(id || '')) {
		id = randomUUID();
		cookies.set(COOKIE, id, {
			path: '/',
			httpOnly: true,
			secure: url.protocol === 'https:',
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 400
		});
	}
	return id;
}

export async function POST({ request, url, cookies }) {
	checkOrigin(request, url);
	if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
		error(415, 'Analytics requests must use JSON.');
	}
	const id = visitorId(cookies, url);
	await sql.begin(async (tx) => {
		await tx`with cleaned as (
				insert into site_analytics_cleanup (id, last_cleaned_on)
				select true, current_date where extract(day from current_date) = 1
				on conflict (id) do update set last_cleaned_on = excluded.last_cleaned_on
				where site_analytics_cleanup.last_cleaned_on < excluded.last_cleaned_on
				returning id
			)
			delete from site_visitor_days
			where visited_on < current_date - interval '400 days'
				and exists (select 1 from cleaned)`;
		await tx`insert into site_visitor_days (visitor_id, visited_on)
			values (${id}::uuid, current_date)
			on conflict (visitor_id, visited_on) do nothing`;
	});
	return new Response(null, { status: 204 });
}

export async function DELETE({ request, url, cookies }) {
	checkOrigin(request, url);
	const id = cookies.get(COOKIE);
	if (UUID.test(id || '')) await sql`delete from site_visitor_days where visitor_id = ${id}::uuid`;
	cookies.delete(COOKIE, { path: '/' });
	return new Response(null, { status: 204 });
}
