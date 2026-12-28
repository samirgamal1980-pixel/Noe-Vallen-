import test from 'node:test';
import assert from 'node:assert/strict';
import { applySectionTranslations, localizedRecord, sectionTranslationValues } from './localization.js';

test('localized records use non-empty Arabic fields and otherwise fall back to English', () => {
	const product = { title: 'Silk dress', summary: 'Soft silk', translations: { ar: { title: 'فستان حرير', summary: '' } } };
	assert.equal(localizedRecord(product, 'ar', ['title', 'summary']).title, 'فستان حرير');
	assert.equal(localizedRecord(product, 'ar', ['title', 'summary']).summary, 'Soft silk');
	assert.equal(localizedRecord(product, 'en', ['title']).title, 'Silk dress');
});

test('page section translations replace text only and retain the original structure', () => {
	const sections = [{
		id: 'faq1',
		type: 'faq',
		settings: { tone: 's--beige' },
		items: [{ q: 'Shipping?', a: '<p>Two days</p>' }]
	}];
	const translated = [{
		id: 'faq1',
		type: 'faq',
		settings: {},
		items: [{ q: 'الشحن؟', a: '<p>يومان</p>' }]
	}];
	const result = applySectionTranslations(sections, translated);
	assert.equal(result[0].settings.tone, 's--beige');
	assert.deepEqual(result[0].items[0], { q: 'الشحن؟', a: '<p>يومان</p>' });
	assert.deepEqual(sectionTranslationValues(sections, translated), translated);
});
