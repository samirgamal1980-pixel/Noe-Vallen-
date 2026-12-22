// Mollie calls this address when a payment changes. It only sends the payment id;
// the status is always fetched from Mollie itself, so a forged call changes nothing.
import { sql } from '$lib/server/db.js';
import { paymentStatus, provider } from '$lib/server/payments.js';
import { markPaid, event } from '$lib/server/orders.js';

export async function POST({ request }) {
	if (provider() !== 'mollie') return new Response('', { status: 200 });
	const f = await request.formData().catch(() => null);
	const id = String(f?.get('id') || '');
	const st = await paymentStatus(id).catch(() => null);
	if (!st?.order_id) return new Response('', { status: 200 });
	const [o] = await sql`select * from orders where id = ${st.order_id}`;
	if (!o) return new Response('', { status: 200 });
	if (st.status === 'paid') await markPaid(o.id, st);
	else if (st.status === 'failed' && o.status === 'pending' && o.payment_id === id) await event(o.id, 'payment', 'Payment did not go through (cancelled, expired or failed)');
	return new Response('', { status: 200 });
}
