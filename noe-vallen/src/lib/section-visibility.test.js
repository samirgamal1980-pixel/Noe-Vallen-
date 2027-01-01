import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { sectionPaths, filterSectionLinks } from './section-visibility.js';

test('hides only calls to action and panels targeting hidden paths', () => {
	const hidden = new Set(['/hidden', '/bespoke']);
	const hero = { type: 'hero', settings: { link1: '/hidden', cta1: 'Hidden', link2: '/visible', cta2: 'Visible' }, items: [] };
	filterSectionLinks(hero, (path) => hidden.has(path));
	assert.equal(hero.settings.cta1, '');
	assert.equal(hero.settings.cta2, 'Visible');
	const feature = { type: 'bespoke-feature', settings: { link: '', cta: 'Visit' }, items: [] };
	assert.ok(sectionPaths(feature).includes('/bespoke'));
	filterSectionLinks(feature, (path) => hidden.has(path));
	assert.equal(feature.settings.cta, '');
	const panels = { type: 'split-panels', settings: {}, items: [{ link: '/hidden' }, { link: '/visible' }] };
	filterSectionLinks(panels, (path) => hidden.has(path));
	assert.deepEqual(panels.items, [{ link: '/visible' }]);
});

test('hidden collections cannot reappear through a story fallback link', () => {
	const stories = { type: 'collection-stories', settings: {}, items: [
		{ collection: 'hidden', link: '/visible', cat: null },
		{ collection: 'visible', link: '/hidden', cat: { url: '/collections/visible' } },
		{ collection: '', link: '/hidden', cat: null }
	] };
	const hidden = new Set(['/collections/hidden', '/hidden']);
	assert.ok(sectionPaths(stories).includes('/collections/hidden'));
	filterSectionLinks(stories, (path) => hidden.has(path));
	assert.deepEqual(stories.items.map((item) => item.collection), ['visible']);
});

test('hidden custom block buttons are removed without removing text', () => {
	const section = { type: 'custom-blocks', settings: {}, items: [
		{ kind: 'button', link: '/hidden' }, { kind: 'text', text: 'Keep' }
	] };
	filterSectionLinks(section, (path) => path === '/hidden');
	assert.deepEqual(section.items, [{ kind: 'text', text: 'Keep' }]);
});
