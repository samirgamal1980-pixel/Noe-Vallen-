import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { restoreMenuItem } from './menu-visibility.js';

test('restoring a parent preserves previously hidden nested links', () => {
	const child = { title: 'Child', enabled: false, items: [] };
	const parent = { title: 'Parent', enabled: false, items: [child] };
	const restored = restoreMenuItem(parent);
	assert.equal(restored.enabled, true);
	assert.equal(restored.items[0].enabled, false);
	assert.equal(parent.enabled, false);
});

test('showing nested links restores the whole branch without changing other data', () => {
	const parent = { enabled: false, url: '/parent', items: [{ enabled: false, items: [{ enabled: false, url: '/child', items: [] }] }] };
	const restored = restoreMenuItem(parent, true);
	assert.equal(restored.enabled, true);
	assert.equal(restored.items[0].enabled, true);
	assert.equal(restored.items[0].items[0].enabled, true);
	assert.equal(restored.items[0].items[0].url, '/child');
	assert.equal(parent.items[0].enabled, false);
});
