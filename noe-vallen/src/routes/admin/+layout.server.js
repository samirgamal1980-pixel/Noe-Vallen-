import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';

export async function load({ locals }) {
	const user = await locals.user();
	const [[n], s] = await Promise.all([
		sql`select
			(select count(*)::int from bespoke_requests where status = 'New Request') as bespoke,
			(select count(*)::int from orders where kind = 'shop' and status = 'paid') as orders,
			(select count(*)::int from reviews where status = 'pending') as reviews,
			(select count(*)::int from contact_messages where not handled) as messages`,
		settings()
	]);
	return { user, counts: n, wordmark: s.site.wordmark, currency: s.site.currency };
}
