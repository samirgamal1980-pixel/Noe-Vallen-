import { fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { bagView } from '$lib/server/bag.js';
import { settings } from '$lib/server/settings.js';
import { createShopOrder, event, OrderError } from '$lib/server/orders.js';
import { DiscountError } from '$lib/server/discounts.js';
import { subscribe } from '$lib/server/forms.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { COUNTRIES } from '$lib/countries.js';
import { isEmail } from '$lib/util.js';
import { whatsappNumber, whatsappOrderUrl } from '$lib/server/whatsapp.js';
import { convertMinor, preferredCurrency } from '$lib/currency.js';
import { exchangeRates, CurrencyRatesUnavailable } from '$lib/server/currency.js';
import { preferredLanguage } from '$lib/languages.js';
import { recordOrderSubmitted } from '$lib/server/bag-analytics.js';
import { reminderBagId } from '$lib/server/checkout-reminders.js';

export async function load({ locals, cookies }) {
	const [s, user, bag] = await Promise.all([settings(), locals.user(), bagView(cookies, { recs: false })]);
	const language = preferredLanguage(cookies.get('nv_language'));
	const countryNames = language === 'ar' ? new Intl.DisplayNames(['ar'], { type: 'region' }) : null;
	const rates = s.shipping.rates.map((rate) => ({
		...rate,
		name: language === 'ar' ? rate.translations?.ar?.name || rate.name : rate.name,
		note: language === 'ar' ? rate.translations?.ar?.note || rate.note : rate.note
	}));
	let last = null;
	if (user) [last] = await sql`select shipping_address, phone from orders where user_id = ${user.id} and kind = 'shop' order by created_at desc limit 1`;
	return {
		bag,
		whatsappReady: !!whatsappNumber(),
		countries: COUNTRIES.map(([code, name]) => [code, countryNames?.of(code) || name]).sort((a, b) => a[1].localeCompare(b[1], language)),
		rates,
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
			discount_code: str(f, 'discount_code', 32),
			billing_same: f.get('billing_same') !== 'no'
		};
		const back = (message, field) => fail(422, { message, field, v });
		if (!allow(ev, 'checkout', 20, 30)) return back(TOO_MANY);
		if (!whatsappNumber()) return back('WhatsApp checkout is not available right now.');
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
		const currency = preferredCurrency(cookies.get('nv_currency'), s.site.currency);
		let fx = { rates: { [s.site.currency]: 1 }, asOf: null };
		if (currency !== s.site.currency) {
			try {
				fx = await exchangeRates();
			} catch (e) {
				if (e instanceof CurrencyRatesUnavailable) return back(e.message);
				throw e;
			}
		}
		let order;
		try {
			order = await createShopOrder({ bag, f: v, user: await locals.user(), currency, exchangeRates: fx.rates, exchangeRateAsOf: fx.asOf, reminderBagId: reminderBagId(cookies) });
		} catch (e) {
			if (e instanceof OrderError || e instanceof DiscountError) return back(e.message);
			console.error('[checkout order creation]', e);
			return fail(500, { message: 'We could not create your order. Please try again.', v });
		}
		try {
			await recordOrderSubmitted(cookies);
		} catch (error) {
			console.error('[order analytics]', error);
		}
		if (v.letters) await subscribe(v.email, 'checkout').catch(() => {});
		cookies.set('nv_order', order.id, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 3 });
		await sql`update orders set payment_provider = 'whatsapp', updated_at = now() where id = ${order.id}`;
		const paymentMethod = v.country === 'EG' ? 'InstaPay' : 'bank transfer';
		await event(order.id, 'payment', `Customer requested ${paymentMethod} instructions through WhatsApp.`);
		const url = whatsappOrderUrl(order, bag.lines.map((l) => ({
			...l,
			unit: convertMinor(l.unit, s.site.currency, currency, fx.rates),
			quantity: l.qty
		})));
		if (!url) return back('WhatsApp checkout is not available right now.');
		redirect(303, url);
	}
};
