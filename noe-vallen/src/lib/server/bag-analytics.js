import { sql } from './db.js';
import { readBag } from './bag.js';
import { analyticsAllowed, currentVisitor, visitorCountry, visitorId } from './analytics.js';

export async function recordBagChange({ cookies, url, getClientAddress }, operation, variantId) {
	if (!analyticsAllowed(cookies)) return;
	const id = visitorId(cookies, url);
	const country = visitorCountry(getClientAddress);
	const lines = readBag(cookies);
	await sql.begin(async (tx) => {
		if (!lines.length) {
			await tx`delete from site_bag_sessions where visitor_id = ${id}::uuid`;
			return;
		}
		await tx`insert into site_bag_sessions (visitor_id, country)
			values (${id}::uuid, ${country})
			on conflict (visitor_id) do update set updated_at = now(), expires_at = now() + interval '30 days', submitted_at = null, country = excluded.country`;
		await tx`delete from site_bag_items where visitor_id = ${id}::uuid`;
		for (const [variant, quantity] of lines) {
			await tx`insert into site_bag_items (visitor_id, variant_id, quantity)
				values (${id}::uuid, ${variant}::uuid, ${quantity})`;
		}
		if (operation === 'add') await tx`insert into site_funnel_events (visitor_id, event_type, product_id, country)
			select ${id}::uuid, 'add_to_bag', product_id, ${country} from variants where id = ${variantId}::uuid`;
	});
}

export async function recordOrderSubmitted(cookies) {
	if (!analyticsAllowed(cookies)) return;
	const id = currentVisitor(cookies);
	if (!id) return;
	await sql.begin(async (tx) => {
		await tx`update site_bag_sessions set submitted_at = now() where visitor_id = ${id}::uuid`;
		await tx`insert into site_funnel_events (visitor_id, event_type)
			values (${id}::uuid, 'order')`;
	});
}
