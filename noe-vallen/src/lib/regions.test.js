import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERNATIONAL_REGION, regionChoice, regionLanguages } from './regions.js';

test('listed bilingual countries retain their currency for either language', () => {
	assert.deepEqual(regionLanguages('AE'), ['en', 'ar']);
	assert.deepEqual(regionChoice('AE', 'en'), { countryCode: 'AE', code: 'AED', language: 'en' });
	assert.deepEqual(regionChoice('AE', 'ar'), { countryCode: 'AE', code: 'AED', language: 'ar' });
});

test('other listed countries use English and their own currency', () => {
	assert.deepEqual(regionChoice('FR', 'en'), { countryCode: 'FR', code: 'EUR', language: 'en' });
	assert.equal(regionChoice('FR', 'ar'), undefined);
});

test('international and unlisted countries use English and USD', () => {
	const international = { countryCode: INTERNATIONAL_REGION, code: 'USD', language: 'en' };
	assert.deepEqual(regionChoice(INTERNATIONAL_REGION, 'en'), international);
	assert.deepEqual(regionLanguages('CA'), ['en']);
	assert.deepEqual(regionChoice('CA', 'en'), { countryCode: 'CA', code: 'CAD', language: 'en' });
	assert.equal(regionChoice('CA', 'fr'), undefined);
	assert.deepEqual(regionChoice('NP', 'ar'), international);
	assert.equal(regionChoice('ZZ', 'en'), undefined);
});
