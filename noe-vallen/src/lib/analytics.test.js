import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { trafficSource } from './analytics.js';

test('traffic sources are categorised without retaining referrer URLs', () => {
	assert.equal(trafficSource('', 'https://shop.example'), 'direct');
	assert.equal(trafficSource('https://shop.example/products/x', 'https://shop.example'), 'direct');
	assert.equal(trafficSource('https://www.google.com/search?q=private', 'https://shop.example'), 'search');
	assert.equal(trafficSource('https://l.instagram.com/', 'https://shop.example'), 'social');
	assert.equal(trafficSource('https://instagram.com.example/', 'https://shop.example'), 'referral');
	assert.equal(trafficSource('', 'https://shop.example', 'Email'), 'email');
});
