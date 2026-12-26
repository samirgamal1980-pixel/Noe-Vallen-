// Background tasks of the running server: payment checks, stock alerts, clean-up.
import { building } from '$app/environment';
import { sql } from './db.js';
import { cancelUnpaidShopOrder, event, syncOrder } from './orders.js';
import { sendStockAlerts } from './forms.js';
import { retention } from './bespoke.js';
import { provider } from './payments.js';

let started = false;

async function every10() {
	// Payments the webhook has not reported yet (for example while the site was down).
	if (provider()) {
		const open = await sql`select * from orders where status = 'pending' and payment_id is not null and updated_at > now() - interval '2 days' order by created_at limit 50`;
		for (const o of open) await syncOrder(o).catch(() => {});
	}
	await sendStockAlerts();
}

async function daily() {
	// Unpaid shop orders are cancelled after three days; payment links for bespoke work stay open.
	const expired = await sql`select id from orders where kind = 'shop' and status = 'pending' and created_at < now() - interval '3 days' order by created_at`;
	for (const order of expired) {
		if (await cancelUnpaidShopOrder(order.id)) {
			await event(order.id, 'cancelled', 'Unpaid order expired after three days; reserved stock released.');
		}
	}
	const n = await retention();
	if (n) console.info(`[retention] ${n} closed bespoke request(s) deleted`);
	const [ips] = await sql`with cleared as (
		update site_view_events set client_ip = null
		where client_ip is not null and viewed_at < now() - interval '365 days'
		returning 1
	) select count(*)::int as count from cleared`;
	const [views] = await sql`with removed as (
		delete from site_view_events where viewed_at < now() - interval '400 days'
		returning 1
	) select count(*)::int as count from removed`;
	if (ips.count || views.count) console.info(`[analytics retention] ${ips.count} IP address(es) cleared; ${views.count} old view event(s) deleted`);
}

export function startJobs() {
	if (building || started || process.env.NV_NO_JOBS) return;
	started = true;
	const run = (f, name) => f().catch((e) => console.error(`[job ${name}]`, e.message));
	setTimeout(() => run(daily, 'daily'), 60_000).unref();
	setInterval(() => run(every10, '10min'), 10 * 60_000).unref();
	setInterval(() => run(daily, 'daily'), 24 * 3600_000).unref();
}

export { every10, daily };
