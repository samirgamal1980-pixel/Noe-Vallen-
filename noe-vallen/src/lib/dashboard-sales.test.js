import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { convertedSalesTotal } from './dashboard-sales.js';

test('converts and combines original sales currencies using USD-based rates', () => {
	const sales = [{ currency: 'USD', total: '10000' }, { currency: 'GBP', total: '8000' }];
	assert.equal(convertedSalesTotal(sales, 'EGP', { GBP: 0.8, EGP: 50 }), 1000000);
	assert.equal(convertedSalesTotal([{ currency: 'USD', total: '10000' }], 'USD', {}), 10000);
});

test('rejects missing rates and unsafe totals instead of reporting partial results', () => {
	assert.throws(() => convertedSalesTotal([{ currency: 'GBP', total: '8000' }], 'USD', {}), RangeError);
	assert.throws(() => convertedSalesTotal([{ currency: 'USD', total: '9007199254740992' }], 'USD', {}), RangeError);
	assert.throws(() => convertedSalesTotal([{ currency: 'USD', total: '9007199254740991' }, { currency: 'USD', total: '1' }], 'USD', {}), RangeError);
});
