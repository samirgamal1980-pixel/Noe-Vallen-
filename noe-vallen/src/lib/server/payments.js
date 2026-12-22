// Payments through Mollie or Stripe, on the provider's own hosted payment page.
// Card details never reach this server. Without PAYMENT_PROVIDER and its key, nothing is charged.
import crypto from 'node:crypto';
import { env } from '$env/dynamic/private';
import { abs } from './mail.js';

const MOLLIE = () => (env.MOLLIE_API_URL || 'https://api.mollie.com/v2').replace(/\/+$/, '');
const STRIPE = () => (env.STRIPE_API_URL || 'https://api.stripe.com/v1').replace(/\/+$/, '');

export function provider() {
	const p = String(env.PAYMENT_PROVIDER || '').trim().toLowerCase();
	if (p === 'mollie' && env.MOLLIE_API_KEY) return 'mollie';
	if (p === 'stripe' && env.STRIPE_SECRET_KEY) return 'stripe';
	return null;
}

export class PaymentError extends Error {}

async function call(url, init) {
	let r;
	try {
		r = await fetch(url, init);
	} catch (e) {
		throw new PaymentError('The payment provider could not be reached. Try again in a moment.');
	}
	const j = await r.json().catch(() => ({}));
	if (!r.ok) {
		console.error('[payment]', r.status, JSON.stringify(j).slice(0, 500));
		throw new PaymentError(j.detail || j.error?.message || 'The payment could not be started. Try again in a moment.');
	}
	return j;
}

const local = (u) => /\/\/(localhost|127\.|0\.0\.0\.0)/.test(u);

/**
 * Start a payment for an order and return the provider's page to send the customer to.
 * order: a row of the orders table; lines: [{ title, unit, qty }]; back: where "cancel" leads.
 */
export async function startPayment(order, lines, { description, back }) {
	const p = provider();
	if (!p) throw new PaymentError('Payments are not connected yet.');
	const done = abs(`/order/${order.number}?key=${order.access_key}`);
	if (p === 'mollie') {
		const body = {
			amount: { currency: order.currency, value: (order.total / 100).toFixed(2) },
			description,
			redirectUrl: done,
			cancelUrl: abs(back),
			metadata: { order_id: order.id, number: order.number }
		};
		const hook = abs('/api/webhooks/mollie');
		if (!local(hook) || env.MOLLIE_API_URL) body.webhookUrl = hook;
		const j = await call(`${MOLLIE()}/payments`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${env.MOLLIE_API_KEY}`, 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		});
		return { id: j.id, url: j._links?.checkout?.href };
	}
	const f = new URLSearchParams();
	f.set('mode', 'payment');
	f.set('success_url', done + '&session_id={CHECKOUT_SESSION_ID}');
	f.set('cancel_url', abs(back));
	f.set('client_reference_id', order.id);
	f.set('customer_email', order.email);
	f.set('metadata[order_id]', order.id);
	f.set('payment_intent_data[metadata][order_id]', order.id);
	f.set('payment_intent_data[description]', description);
	const items = [...lines];
	if (order.shipping > 0) items.push({ title: order.shipping_method || 'Delivery', unit: order.shipping, qty: 1 });
	items.forEach((l, i) => {
		f.set(`line_items[${i}][quantity]`, String(l.qty));
		f.set(`line_items[${i}][price_data][currency]`, order.currency.toLowerCase());
		f.set(`line_items[${i}][price_data][unit_amount]`, String(l.unit));
		f.set(`line_items[${i}][price_data][product_data][name]`, l.title.slice(0, 250));
	});
	const j = await call(`${STRIPE()}/checkout/sessions`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': crypto.randomUUID() },
		body: f
	});
	return { id: j.id, url: j.url };
}

/**
 * Ask the provider how a payment stands. Returns { order_id, status: paid|pending|failed, amount, currency }.
 */
export async function paymentStatus(id) {
	const p = provider();
	if (!p || !id) return null;
	if (p === 'mollie') {
		if (!/^tr_[A-Za-z0-9]+$/.test(id)) return null;
		const j = await call(`${MOLLIE()}/payments/${id}`, { headers: { Authorization: `Bearer ${env.MOLLIE_API_KEY}` } });
		const status = j.status === 'paid' ? 'paid' : ['canceled', 'expired', 'failed'].includes(j.status) ? 'failed' : 'pending';
		return { order_id: j.metadata?.order_id, status, amount: Math.round(parseFloat(j.amount?.value || '0') * 100), currency: j.amount?.currency };
	}
	if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return null;
	const j = await call(`${STRIPE()}/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
	const status = j.payment_status === 'paid' ? 'paid' : j.status === 'expired' ? 'failed' : 'pending';
	return { order_id: j.metadata?.order_id, status, amount: j.amount_total, currency: String(j.currency || '').toUpperCase() };
}

/** Check a Stripe webhook's signature. Returns the event, or null if it is not genuine. */
export function stripeEvent(raw, header) {
	if (!env.STRIPE_WEBHOOK_SECRET || !header) return null;
	const parts = Object.fromEntries(header.split(',').map((x) => x.split('=')));
	const sigs = header.split(',').filter((x) => x.startsWith('v1=')).map((x) => x.slice(3));
	const t = Number(parts.t);
	if (!t || Math.abs(Date.now() / 1000 - t) > 600) return null;
	const want = crypto.createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(`${t}.${raw}`).digest('hex');
	const ok = sigs.some((s) => s.length === want.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(want)));
	if (!ok) return null;
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}
