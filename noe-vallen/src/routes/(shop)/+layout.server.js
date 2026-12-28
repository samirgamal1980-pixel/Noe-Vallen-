import { error } from '@sveltejs/kit';
import { site } from '$lib/server/site.js';
import { bagView } from '$lib/server/bag.js';
import { countryCurrency, preferredCurrency } from '$lib/currency.js';
import { exchangeRates, CurrencyRatesUnavailable } from '$lib/server/currency.js';
import { preferredLanguage } from '$lib/languages.js';
import { INTERNATIONAL_REGION } from '$lib/regions.js';

export async function load({ locals, cookies, depends }) {
	depends('app:bag');
	const language = preferredLanguage(cookies.get('nv_language'));
	const [s, user, bag] = await Promise.all([site(language), locals.user(), bagView(cookies)]);
	const requestedCurrency = cookies.get('nv_currency');
	let currency = preferredCurrency(requestedCurrency, s.currency);
	let selectedRegion = countryCurrency(cookies.get('nv_region'));
	let currencyWarning = !!requestedCurrency && requestedCurrency !== currency;
	if (currencyWarning) {
		cookies.delete('nv_currency', { path: '/' });
		cookies.delete('nv_region', { path: '/' });
		selectedRegion = undefined;
	}
	let fx = { rates: { [s.currency]: 1 }, asOf: null };
	if (currency !== s.currency) {
		try {
			fx = await exchangeRates();
		} catch (cause) {
			if (cause instanceof CurrencyRatesUnavailable) error(503, cause.message);
			throw cause;
		}
		if (!fx.rates[currency] || !fx.rates[s.currency]) {
			cookies.delete('nv_currency', { path: '/' });
			cookies.delete('nv_region', { path: '/' });
			currency = s.currency;
			selectedRegion = undefined;
			currencyWarning = true;
		}
	}
	return {
		site: { ...s, baseCurrency: s.currency, currency, exchangeRates: fx.rates, exchangeRatesAsOf: fx.asOf },
		language,
		region: cookies.get('nv_region') === INTERNATIONAL_REGION && currency === 'USD'
			? INTERNATIONAL_REGION
			: selectedRegion?.code === currency ? selectedRegion.countryCode : '',
		currencyWarning,
		user,
		bag
	};
}
