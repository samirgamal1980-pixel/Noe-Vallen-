import { CURRENCIES } from '$lib/currency.js';

const ENDPOINT = 'https://open.er-api.com/v6/latest/USD';
const CACHE_MS = 6 * 60 * 60 * 1000;
const RATE_CODES = [...new Set(['EUR', ...CURRENCIES.map(({ code }) => code)])];
let cached = null;

export class CurrencyRatesUnavailable extends Error {}

export async function exchangeRates() {
	if (cached && Date.now() < cached.expiresAt) return cached;

	let response;
	try {
		response = await fetch(ENDPOINT, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
	} catch (cause) {
		throw new CurrencyRatesUnavailable('Currency conversion is temporarily unavailable. Try again later.', { cause });
	}
	if (!response.ok) throw new CurrencyRatesUnavailable(`The currency-rate service returned HTTP ${response.status}.`);
	const result = await response.json();
	const updatedAt = Number(result.time_last_update_unix) * 1000;
	if (result.result !== 'success' || result.base_code !== 'USD' || !Number.isFinite(updatedAt)) {
		throw new CurrencyRatesUnavailable('The currency-rate service returned an invalid response.');
	}
	const rates = { USD: 1 };
	for (const code of RATE_CODES) {
		const rate = Number(result.rates?.[code]);
		if (Number.isFinite(rate) && rate > 0) rates[code] = rate;
	}
	const nextUpdate = Number(result.time_next_update_unix) * 1000;
	cached = {
		rates,
		asOf: new Date(updatedAt).toISOString(),
		expiresAt: Math.min(Number.isFinite(nextUpdate) && nextUpdate > Date.now() ? nextUpdate : Date.now() + CACHE_MS, Date.now() + CACHE_MS)
	};
	return cached;
}
