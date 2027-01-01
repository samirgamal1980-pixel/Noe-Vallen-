import { isIP } from 'node:net';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { sql } from '$lib/server/db.js';
import { analyticsAllowed, currentVisitor, visitorCountry, visitorId } from '$lib/server/analytics.js';
import { readBag } from '$lib/server/bag.js';

const COOKIE = 'nv_analytics_visitor';
const EXCLUDED = /^\/(?:admin|account|auth|api|checkout|order)(?:\/|$)/;

function checkOrigin(request, url) {
	if (request.headers.get('origin') !== url.origin) error(403, 'Analytics requests must come from this website.');
}

function consent(cookies) {
	const value = cookies.get('nv_consent') || '';
	return { analytics: analyticsAllowed(cookies), marketing: value === 'a1m1v2' };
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
	if (EXCLUDED.test(path) && path !== '/checkout') return new Response(null, { status: 204 });
	const source = ['direct', 'search', 'social', 'email', 'referral'].includes(payload?.source) ? payload.source : 'direct';
	const country = visitorCountry(getClientAddress);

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
		if (path === '/checkout') {
			await tx`insert into site_funnel_events (visitor_id, event_type, country, source)
				values (${id}::uuid, 'checkout', ${country}, ${source})`;
			return;
		}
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
		await tx`insert into site_visitor_days (visitor_id, visited_on, country, source)
			values (${id}::uuid, current_date, ${country}, ${source})
			on conflict (visitor_id, visited_on) do update set
				country = coalesce(site_visitor_days.country, excluded.country),
				source = coalesce(site_visitor_days.source, excluded.source)`;
		await tx`update site_bag_sessions set updated_at = now(), country = coalesce(${country}, country)
			where visitor_id = ${id}::uuid and submitted_at is null and expires_at > now()`;
		const bag = readBag(cookies).filter(([, quantity]) => quantity <= 20);
		if (bag.length) {
			const [created] = await tx`insert into site_bag_sessions (visitor_id, country)
				values (${id}::uuid, ${country}) on conflict (visitor_id) do nothing returning visitor_id`;
			if (created) for (const [variant, quantity] of bag) {
				await tx`insert into site_bag_items (visitor_id, variant_id, quantity)
					select ${id}::uuid, id, ${quantity} from variants where id = ${variant}::uuid
					on conflict (visitor_id, variant_id) do nothing`;
			}
		} else {
			await tx`delete from site_bag_sessions where visitor_id = ${id}::uuid`;
		}
		await tx`insert into site_view_events (visitor_id, page_path, product_id, product_slug, client_ip)
			values (${id}::uuid, ${path}, ${product?.id || null}::uuid, ${product?.slug || null}, ${ip}::inet)`;
	});
	return new Response(null, { status: 204 });
}

export async function DELETE({ request, url, cookies }) {
	checkOrigin(request, url);
	const id = currentVisitor(cookies);
	if (id) {
		await sql.begin(async (tx) => {
			await tx`delete from site_visitor_days where visitor_id = ${id}::uuid`;
			await tx`delete from site_view_events where visitor_id = ${id}::uuid`;
			await tx`delete from site_funnel_events where visitor_id = ${id}::uuid`;
			await tx`delete from site_bag_sessions where visitor_id = ${id}::uuid`;
		});
	}
	cookies.delete(COOKIE, { path: '/' });
	return new Response(null, { status: 204 });
}

export async function PATCH({ request, url, cookies }) {
	checkOrigin(request, url);
	const id = currentVisitor(cookies);
	if (id) await sql`update site_view_events set client_ip = null where visitor_id = ${id}::uuid`;
	return new Response(null, { status: 204 });
}
