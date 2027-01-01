import test from 'node:test';
import assert from 'node:assert/strict';
import { discountAmount, normalizeDiscountCode } from './discounts.js';

test('discount codes are normalized and malformed codes are rejected', () => {
	assert.equal(normalizeDiscountCode('  launch-25  '), 'LAUNCH-25');
	for (const code of ['', 'AB', 'bad code', 'A'.repeat(33)]) assert.equal(normalizeDiscountCode(code), '');
});

test('percentage discounts round down in the order currency', () => {
	assert.equal(discountAmount(999, 15), 149);
	assert.equal(discountAmount(1000, 25), 250);
	assert.throws(() => discountAmount(-1, 25), RangeError);
	assert.throws(() => discountAmount(1000, 100), RangeError);
});
