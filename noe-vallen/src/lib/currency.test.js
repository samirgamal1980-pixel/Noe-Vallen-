import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENCIES, COUNTRY_CURRENCIES, convertMinor, convertedLineSubtotal, countryCurrency, currencySymbol, preferredCurrency } from './currency.js';
import { moneyIn } from './util.js';

const rates = { USD: 1, GBP: 0.78, EGP: 53.8, AED: 3.67, SAR: 3.75 };

test('currency preference defaults to USD and rejects unsupported values', () => {
	assert.equal(preferredCurrency(null), 'USD');
	assert.equal(preferredCurrency('GBP'), 'GBP');
	assert.equal(preferredCurrency('EUR', 'EUR'), 'EUR');
	assert.equal(preferredCurrency('XX'), 'USD');
	assert.ok(COUNTRY_CURRENCIES.length >= 240);
	assert.ok(CURRENCIES.every(({ code }) => /^[A-Z]{3}$/.test(code)));
	assert.ok(COUNTRY_CURRENCIES.some(({ countryCode, code }) => countryCode === 'EG' && code === 'EGP'));
	assert.ok(COUNTRY_CURRENCIES.some(({ countryCode, code }) => countryCode === 'US' && code === 'USD'));
});

test('converts minor units using USD-based rates and preserves the base amount', () => {
	assert.equal(convertMinor(10000, 'USD', 'USD', rates), 10000);
	assert.equal(convertMinor(10000, 'USD', 'GBP', rates), 7800);
	assert.equal(convertMinor(7800, 'GBP', 'USD', rates), 10000);
});

test('country selection resolves its currency and rejects unknown regions', () => {
	assert.equal(countryCurrency('EG')?.code, 'EGP');
	assert.equal(countryCurrency('US')?.code, 'USD');
	assert.equal(countryCurrency('FR')?.code, 'EUR');
	assert.equal(countryCurrency('DE')?.code, 'EUR');
	assert.equal(countryCurrency('BG')?.code, 'EUR');
	assert.equal(countryCurrency('CW')?.code, 'XCG');
	assert.equal(countryCurrency('SX')?.code, 'XCG');
	assert.equal(countryCurrency('SL')?.code, 'SLE');
	assert.equal(countryCurrency('AQ'), undefined);
	assert.equal(countryCurrency('invalid'), undefined);
});

test('line subtotal uses rounded per-unit prices, matching saved order lines', () => {
	assert.equal(convertedLineSubtotal([{ unit: 100, qty: 3 }, { unit: 250, qty: 2 }], 'USD', 'GBP', rates), 624);
});

test('conversion rejects non-integer amounts and unavailable rates', () => {
	assert.throws(() => convertMinor(1.5, 'USD', 'GBP', rates), RangeError);
	assert.throws(() => convertMinor(100, 'USD', 'EUR', rates), RangeError);
});

test('product prices use English currency labels in English and Arabic symbols in Arabic', () => {
	assert.equal(currencySymbol('USD'), '$');
	assert.equal(currencySymbol('GBP'), '£');
	assert.equal(currencySymbol('SAR'), 'SAR');
	assert.equal(currencySymbol('SAR', 'ar'), 'ر.س.');
	assert.equal(currencySymbol('EGP'), 'E£');
	assert.equal(currencySymbol('AED'), 'AED');
	assert.equal(moneyIn(10000, 'USD', 'USD', 'en-IE', rates, 'narrowSymbol'), '$100');
	assert.equal(moneyIn(10000, 'USD', 'GBP', 'en-IE', rates, 'narrowSymbol'), '£78');
	assert.match(moneyIn(10000, 'USD', 'SAR', 'en-IE', rates, 'narrowSymbol', 'en'), /SAR/);
	assert.match(moneyIn(10000, 'USD', 'SAR', 'en-IE', rates, 'narrowSymbol', 'ar'), /ر\.س\./);
	assert.match(moneyIn(10000, 'USD', 'USD', 'en-IE', rates), /US\$/);
});
