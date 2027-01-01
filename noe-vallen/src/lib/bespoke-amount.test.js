import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { bespokeAmount } from './bespoke-amount.js';

test('accepts amounts with the selected currency symbol or code', () => {
	assert.equal(bespokeAmount('$3000', 'USD'), 300000);
	assert.equal(bespokeAmount('1500.50 USD', 'USD'), 150050);
	assert.equal(bespokeAmount('1500,50', 'USD'), 150050);
});

test('rejects invalid, mismatched and out-of-range amounts', () => {
	for (const value of ['', '£3000', '12xyz', '1,000.00', '0', '-1', '21474836.48']) {
		assert.equal(bespokeAmount(value, 'USD'), null, value);
	}
});
