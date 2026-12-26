import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { sql } from '$lib/server/db.js';

const COOKIE = 'nv_analytics_visitor';
const CONSENT_COOKIE = 'nv_consent';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EXCLUDED = /^\/(?:admin|account|auth|api|checkout|order)(?:\/|$)/;

function checkOrigin(request, url) {
	if (request.headers.get('origin') !== url.origin) error(403, 'Analytics requests must come from this website.');
}

function consent(cookies) {
	const value = cookies.get(CONSENT_COOKIE) || '';
	return { analytics: /^a1m[01]$/.test(value), marketing: value === 'a1m1' };
}

function pagePath(value, url) {
	if (typeof value !== 'string' || value.length > 512 || !value.startsWith('/') || value.startsWith('//') || /[?#\u0000-\u001f]/.test(value)) {
		error(400, 'A valid page path is required.');
	}
	let parsed;
	try {
		parsed = new URL(value, url.origin);
	} catch {
		error(400, 'A valid page path is required.');
	}
	if (parsed.origin !== url.origin || parsed.pathname !== value) error(400, 'A valid page path is required.');
	return value.length > 1 ? value.replace(/\/+$/, '') : value;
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

export async function POST({ request, url, cookies, getClientAddress }) {
	checkOrigin(request, url);
	if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
		error(415, 'Analytics requests must use JSON.');
	}
	const allowed = consent(cookies);
	if (!allowed.analytics) return new Response(null, { status: 204 });
	const body = await request.text();
	if (body.length > 2048) error(413, 'Analytics request is too large.');
	let payload;
	try {
		payload = JSON.parse(body);
	} catch {
		error(400, 'Analytics request must contain valid JSON.');
	}
	const path = pagePath(payload?.path, url);
	if (EXCLUDED.test(path)) return new Response(null, { status: 204 });

	let product = null;
	if (path.startsWith('/products/')) {
		const match = /^\/products\/([a-z0-9]+(?:-[a-z0-9]+)*)$/i.exec(path);
		if (!match) return new Response(null, { status: 204 });
		const [found] = await sql`select id, slug from products where slug = ${match[1]} and status = 'active' limit 1`;
		if (!found) return new Response(null, { status: 204 });
		product = found;
	}

	let ip = null;
	if (allowed.marketing) {
		if (env.NODE_ENV === 'production' && !env.ADDRESS_HEADER) {
			error(503, 'Trusted proxy IP forwarding must be configured before marketing analytics can store IP addresses.');
		}
		const address = getClientAddress();
		if (typeof address !== 'string' || isIP(address) === 0) {
			error(503, 'The visitor IP address could not be determined for opted-in marketing analytics.');
		}
		ip = address;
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
		await tx`insert into site_view_events (visitor_id, page_path, product_id, product_slug, client_ip)
			values (${id}::uuid, ${path}, ${product?.id || null}::uuid, ${product?.slug || null}, ${ip}::inet)`;
	});
	return new Response(null, { status: 204 });
}

export async function DELETE({ request, url, cookies }) {
	checkOrigin(request, url);
	const id = cookies.get(COOKIE);
	if (UUID.test(id || '')) {
		await sql.begin(async (tx) => {
			await tx`delete from site_visitor_days where visitor_id = ${id}::uuid`;
			await tx`delete from site_view_events where visitor_id = ${id}::uuid`;
		});
	}
	cookies.delete(COOKIE, { path: '/' });
	return new Response(null, { status: 204 });
}

export async function PATCH({ request, url, cookies }) {
	checkOrigin(request, url);
	const id = cookies.get(COOKIE);
	if (UUID.test(id || '')) await sql`update site_view_events set client_ip = null where visitor_id = ${id}::uuid`;
	return new Response(null, { status: 204 });
}
