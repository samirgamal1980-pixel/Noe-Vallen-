import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERNATIONAL_REGION, regionChoice, regionLanguages } from './regions.js';

test('listed bilingual countries retain their currency for either language', () => {
	assert.deepEqual(regionLanguages('EG'), ['en', 'ar']);
	assert.deepEqual(regionChoice('EG', 'en'), { countryCode: 'EG', code: 'EGP', language: 'en' });
	assert.deepEqual(regionChoice('EG', 'ar'), { countryCode: 'EG', code: 'EGP', language: 'ar' });
	assert.deepEqual(regionChoice('AE', 'ar'), { countryCode: 'AE', code: 'AED', language: 'ar' });
});

test('other listed countries use English and their own currency', () => {
	assert.deepEqual(regionChoice('FR', 'en'), { countryCode: 'FR', code: 'EUR', language: 'en' });
	assert.equal(regionChoice('FR', 'ar'), undefined);
});

test('international and unlisted countries use English and USD', () => {
	const international = { countryCode: INTERNATIONAL_REGION, code: 'USD', language: 'en' };
	assert.deepEqual(regionChoice(INTERNATIONAL_REGION, 'en'), international);
	assert.deepEqual(regionChoice('CA', 'en'), { countryCode: 'CA', code: 'CAD', language: 'en' });
	assert.deepEqual(regionChoice('NP', 'ar'), international);
	assert.equal(regionChoice('ZZ', 'en'), undefined);
});
