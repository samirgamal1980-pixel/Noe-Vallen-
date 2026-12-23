import { fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { bagView } from '$lib/server/bag.js';
import { settings } from '$lib/server/settings.js';
import { createShopOrder, event } from '$lib/server/orders.js';
import { provider, startPayment, PaymentError } from '$lib/server/payments.js';
import { subscribe } from '$lib/server/forms.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { isEmail, countryName } from '$lib/util.js';
import { whatsappNumber, whatsappOrderUrl } from '$lib/server/whatsapp.js';

export async function load({ locals, cookies }) {
	const [s, user, bag] = await Promise.all([settings(), locals.user(), bagView(cookies, { recs: false })]);
	let last = null;
	if (user) [last] = await sql`select shipping_address, phone from orders where user_id = ${user.id} and kind = 'shop' order by created_at desc limit 1`;
	return {
		bag,
		ready: !!provider(),
		whatsappReady: !!whatsappNumber(),
		countries: s.shipping.countries.map((c) => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1])),
		rates: s.shipping.rates,
		prefill: { email: user?.email || '', name: last?.shipping_address?.name || user?.name || '', phone: last?.phone || user?.phone || '', ...(last?.shipping_address || {}) },
		seo: { title: 'Checkout', noindex: true }
	};
}

const str = (f, k, n = 200) => String(f.get(k) || '').trim().slice(0, n);

export const actions = {
	default: async (ev) => {
		const { request, cookies, locals } = ev;
		const f = await request.formData();
		const v = {
			email: str(f, 'email'), phone: str(f, 'phone', 40), name: str(f, 'name'), line1: str(f, 'line1'), line2: str(f, 'line2'),
			postcode: str(f, 'postcode', 20), city: str(f, 'city', 120), region: str(f, 'region', 120), country: str(f, 'country', 2),
			shipping: str(f, 'shipping', 60), note: str(f, 'note', 1000), terms: f.get('terms') === 'yes', letters: f.get('letters') === 'yes',
			billing_same: f.get('billing_same') !== 'no'
		};
		const back = (message, field) => fail(422, { message, field, v });
		if (!allow(ev, 'checkout', 20, 30)) return back(TOO_MANY);
		const method = str(f, 'method', 20);
		const viaWhatsApp = method === 'whatsapp';
		if (viaWhatsApp && !whatsappNumber()) return back('WhatsApp checkout is not available right now.');
		if (!viaWhatsApp && !provider()) return back('Payments are not connected yet, so orders cannot be placed.');
		if (!isEmail(v.email)) return back('Enter your email address.', 'email');
		for (const [k, label] of [['name', 'your full name'], ['line1', 'the street and house number'], ['postcode', 'the postcode'], ['city', 'the town or city']]) if (!v[k]) return back(`Enter ${label}.`, k);
		const s = await settings();
		if (!s.shipping.countries.includes(v.country)) return back('Choose a country we deliver to.', 'country');
		if (!v.terms) return back('Accept the terms and conditions to place your order.', 'terms');
		if (!v.billing_same) {
			v.billing = { name: str(f, 'b_name'), line1: str(f, 'b_line1'), line2: str(f, 'b_line2'), postcode: str(f, 'b_postcode', 20), city: str(f, 'b_city', 120), country: str(f, 'b_country', 2) };
			if (!v.billing.name || !v.billing.line1 || !v.billing.city || !v.billing.country) return back('Complete the billing address, or tick “same as delivery”.', 'b_name');
		}
		const bag = await bagView(cookies, { recs: false });
		let order;
		try {
			order = await createShopOrder({ bag, f: v, user: await locals.user() });
		} catch (e) {
			return back(e.message);
		}
		if (v.letters) await subscribe(v.email, 'checkout').catch(() => {});
		cookies.set('nv_order', order.id, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 3 });
		if (viaWhatsApp) {
			await sql`update orders set payment_provider = 'whatsapp', updated_at = now() where id = ${order.id}`;
			await event(order.id, 'payment', 'Customer requested Instapay payment instructions through WhatsApp.');
			const url = whatsappOrderUrl(order, bag.lines.map((l) => ({ ...l, quantity: l.qty })));
			if (!url) return back('WhatsApp checkout is not available right now.');
			redirect(303, url);
		}
		let pay;
		try {
			pay = await startPayment(order, bag.lines.map((l) => ({ title: [l.title, l.colour, l.size].filter(Boolean).join(', '), unit: l.unit, qty: l.qty })), {
				description: `${s.site.wordmark} order ${order.number}`,
				back: `/order/${order.number}?key=${order.access_key}`
			});
		} catch (e) {
			if (e instanceof PaymentError) redirect(303, `/order/${order.number}?key=${order.access_key}&problem=1`);
			throw e;
		}
		await sql`update orders set payment_provider = ${provider()}, payment_id = ${pay.id}, updated_at = now() where id = ${order.id}`;
		await event(order.id, 'payment', `Payment started (${pay.id})`);
		redirect(303, pay.url);
	}
};
