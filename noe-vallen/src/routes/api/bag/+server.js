import { json } from '@sveltejs/kit';
import { changeBag, BagError } from '$lib/server/bag.js';
import { recordBagChange } from '$lib/server/bag-analytics.js';
import { recordReminderBag } from '$lib/server/checkout-reminders.js';

/** POST { op: add|set, id, qty } */
export async function POST(ev) {
	const { request, cookies } = ev;
	const b = await request.json().catch(() => ({}));
	try {
		const qty = Math.max(0, Math.min(99, parseInt(b.qty, 10) || 0));
		await changeBag(cookies, String(b.id || ''), b.op === 'add' ? Math.max(1, qty) : qty, b.op === 'add' ? 'add' : 'set');
		try {
			await recordBagChange(ev, b.op, String(b.id || ''));
		} catch (error) {
			console.error('[bag analytics]', error);
		}
		try {
			await recordReminderBag(await ev.locals.user(), cookies, ev.url);
		} catch (error) {
			console.error('[checkout reminder bag]', error);
		}
		return json({ ok: true });
	} catch (e) {
		if (e instanceof BagError) return json({ error: e.message }, { status: 422 });
		throw e;
	}
}
