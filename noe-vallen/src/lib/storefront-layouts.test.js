import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { storefrontLayoutForRoute, storefrontSlotVisible } from './storefront-layouts.js';
import { safeBlockLink, invalidBlockLink } from './sections/schema.js';

test('maps built-in route groups without affecting editable pages', () => {
	assert.equal(storefrontLayoutForRoute('/(shop)/products/[slug]'), 'product');
	assert.equal(storefrontLayoutForRoute('/(shop)/account/(in)/details'), 'account');
	assert.equal(storefrontLayoutForRoute('/(shop)/checkout'), 'checkout');
	assert.equal(storefrontLayoutForRoute('/(shop)/[slug]'), null);
});

test('custom button links accept ordinary links and reject unsafe protocols', () => {
	assert.equal(safeBlockLink('/bag'), true);
	assert.equal(safeBlockLink('https://example.test'), true);
	assert.equal(safeBlockLink('javascript:alert(1)'), false);
	assert.equal(safeBlockLink('//example.test'), false);
	assert.equal(safeBlockLink('/\\example.test'), false);
	assert.equal(invalidBlockLink([{ type: 'custom-blocks', items: [{ kind: 'button', link: 'javascript:alert(1)' }] }]), true);
});

test('built-in sections stay visible unless explicitly hidden', () => {
	assert.equal(storefrontSlotVisible({}, 'reviews'), true);
	assert.equal(storefrontSlotVisible({ reviews: { enabled: false } }, 'reviews'), false);
	assert.equal(storefrontSlotVisible({ reviews: { enabled: true } }, 'reviews'), true);
});
