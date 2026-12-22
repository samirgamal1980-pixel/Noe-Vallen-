import { json } from '@sveltejs/kit';
import { changeBag, BagError } from '$lib/server/bag.js';

/** POST { op: add|set, id, qty } */
export async function POST({ request, cookies }) {
	const b = await request.json().catch(() => ({}));
	try {
		const qty = Math.max(0, Math.min(99, parseInt(b.qty, 10) || 0));
		await changeBag(cookies, String(b.id || ''), b.op === 'add' ? Math.max(1, qty) : qty, b.op === 'add' ? 'add' : 'set');
		return json({ ok: true });
	} catch (e) {
		if (e instanceof BagError) return json({ error: e.message }, { status: 422 });
		throw e;
	}
}
