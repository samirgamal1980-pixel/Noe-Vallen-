import { error, redirect, fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';
import { orderItems, syncOrder, event } from '$lib/server/orders.js';
import { provider, startPayment, PaymentError } from '$lib/server/payments.js';
import { writeBag } from '$lib/server/bag.js';
import { src } from '$lib/img.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

async function find(params, url, locals) {
	const n = parseInt(params.number, 10);
	if (!(n > 0)) error(404, 'Order not found');
	const [o] = await sql`select * from orders where number = ${n}`;
	if (!o) error(404, 'Order not found');
	const user = await locals.user();
	const key = url.searchParams.get('key') || '';
	const mine = (key && key === o.access_key) || (user && (user.id === o.user_id || canAccessAdminPath(user.role, '/admin/orders')));
	if (!mine) error(404, 'Order not found');
	return o;
}

export async function load({ params, url, locals, cookies }) {
	let o = await find(params, url, locals);
	if (o.status === 'pending' && o.payment_id) o = await syncOrder(o);
	if (['paid', 'shipped', 'completed'].includes(o.status) && cookies.get('nv_order') === o.id) {
		writeBag(cookies, []);
		cookies.delete('nv_order', { path: '/' });
	}
	const items = await orderItems(o.id);
	const s = await settings();
	let request = null;
	if (o.bespoke_request_id) [request] = await sql`select ref, name from bespoke_requests where id = ${o.bespoke_request_id}`;
	return {
		order: {
			number: o.number, kind: o.kind, status: o.status, email: o.email, currency: o.currency, subtotal: o.subtotal, shipping: o.shipping, total: o.total,
			discount_code: o.discount_code, discount_amount: o.discount_amount,
			shipping_method: o.shipping_method, shipping_address: o.shipping_address, billing_address: o.billing_address, tracking: o.tracking,
			created_at: o.created_at, paid_at: o.paid_at, started: !!o.payment_id, payment_provider: o.payment_provider
		},
		items: items.map((i) => ({ title: i.title, colour: i.colour, size: i.size, qty: i.quantity, total: i.unit_price * i.quantity, image: i.image ? src({ path: i.image, widths: [540] }, 540) : null })),
		request,
		key: url.searchParams.get('key') || '',
		problem: url.searchParams.has('problem'),
		ready: !!provider(),
		wordmark: s.site.wordmark,
		seo: { title: `Order ${o.number}`, noindex: true }
	};
}

export const actions = {
	pay: async ({ params, url, locals }) => {
		const o = await find(params, url, locals);
		if (o.status !== 'pending') return fail(409, { message: 'This order does not need paying.' });
		if (o.kind === 'shop' && o.payment_provider === 'whatsapp') return fail(409, { message: 'Shop orders are paid by WhatsApp. Continue your WhatsApp chat for payment instructions.' });
		if (!provider()) return fail(503, { message: 'Payments are not connected yet.' });
		const s = await settings();
		const items = await orderItems(o.id);
		let pay;
		try {
			pay = await startPayment(o, items.map((i) => ({ title: [i.title, i.colour, i.size].filter(Boolean).join(', '), unit: i.unit_price, qty: i.quantity })), {
				description: o.kind === 'bespoke' ? items[0]?.title || `${s.site.wordmark} payment ${o.number}` : `${s.site.wordmark} order ${o.number}`,
				back: `/order/${o.number}?key=${o.access_key}`
			});
		} catch (e) {
			if (e instanceof PaymentError) return fail(502, { message: e.message });
			throw e;
		}
		await sql`update orders set payment_provider = ${provider()}, payment_id = ${pay.id}, updated_at = now() where id = ${o.id}`;
		await event(o.id, 'payment', `Payment started (${pay.id})`);
		redirect(303, pay.url);
	}
};
