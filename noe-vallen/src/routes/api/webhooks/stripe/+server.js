// Stripe calls this address with signed events. Only genuine, signed events are used,
// and the session is fetched from Stripe again before an order is marked paid.
import { sql } from '$lib/server/db.js';
import { paymentStatus, stripeEvent, provider } from '$lib/server/payments.js';
import { markPaid } from '$lib/server/orders.js';

export async function POST({ request }) {
	if (provider() !== 'stripe') return new Response('', { status: 200 });
	const raw = await request.text();
	const ev = stripeEvent(raw, request.headers.get('stripe-signature'));
	if (!ev) return new Response('bad signature', { status: 400 });
	if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(ev.type)) {
		const st = await paymentStatus(ev.data?.object?.id).catch(() => null);
		if (st?.status === 'paid' && st.order_id) {
			const [o] = await sql`select id from orders where id = ${st.order_id}`;
			if (o) await markPaid(o.id, st);
		}
	}
	return new Response('', { status: 200 });
}
