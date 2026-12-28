import { json } from '@sveltejs/kit';
import { regionChoice } from '$lib/regions.js';
import { exchangeRates, CurrencyRatesUnavailable } from '$lib/server/currency.js';
import { settings } from '$lib/server/settings.js';

export async function POST({ request, cookies, url }) {
	const form = await request.formData();
	const region = regionChoice(form.get('region'), form.get('language') || 'en');
	if (!region) return json({ message: 'Please choose a valid country or region.' }, { status: 400 });

	const base = (await settings()).site.currency;
	if (region.code !== base) {
		let rates;
		try {
			({ rates } = await exchangeRates());
		} catch (cause) {
			if (cause instanceof CurrencyRatesUnavailable) return json({ message: 'Currency conversion is temporarily unavailable. Please try again.' }, { status: 503 });
			throw cause;
		}
		if (!rates[region.code] || !rates[base]) {
			return json({ message: 'Currency conversion is not available for this country or region.' }, { status: 422 });
		}
	}

	const options = { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 * 24 * 365 };
	cookies.set('nv_region', region.countryCode, options);
	cookies.set('nv_currency', region.code, options);
	cookies.set('nv_language', region.language, { ...options, httpOnly: false });
	return json({ ok: true });
}
