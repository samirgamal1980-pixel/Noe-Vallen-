import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignImage } from './image-overrides.js';

test('maps original desktop and mobile demo images to campaign files', () => {
	assert.deepEqual(campaignImage({ path: 'demo/demo-hero-8f97968b', alt: 'Hero' }), {
		path: 'demo-nv-hero.webp',
		alt: 'Hero'
	});
	assert.equal(campaignImage({ path: 'demo/demo-hero-m-a62444fb' }).path, 'demo-nv-hero-m.webp');
	assert.equal(campaignImage({ path: 'demo/demo-journal-the-craft-behind-our-collections-5661b6bc' }).path, 'demo-nv-journal-the-craft-behind-our-collections.webp');
});

test('maps the original tailoring image in both demo and imported content', () => {
	for (const path of ['demo-tailoring.webp', 'demo/demo-tailoring-50166445']) {
		assert.deepEqual(campaignImage({ path, alt: 'A blazer' }), {
			path: 'demo-nv-tailoring.webp',
			alt: 'A pink satin slip dress on a mannequin'
		});
	}
});

test('does not override replacement uploads or unrelated images', () => {
	for (const path of ['demo/demo-hero-12345678', 'other/demo-hero-8f97968b', 'demo/demo-tailoring-12345678', 'demo/toString']) {
		const media = { path };
		assert.equal(campaignImage(media), media);
	}
	assert.equal(campaignImage(null), null);
});
