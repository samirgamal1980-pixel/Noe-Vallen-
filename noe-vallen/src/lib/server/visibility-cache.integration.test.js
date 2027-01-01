import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';

const baseUrl = process.env.VISIBILITY_TEST_BASE_URL;

test('menu visibility changes from another process are reflected immediately', { skip: !baseUrl }, async () => {
	const url = new URL(baseUrl);
	assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'The test server must be local.');
	assert.equal(process.env.VISIBILITY_TEST_ISOLATED, 'true', 'Use an isolated staging database.');
	assert.ok(process.env.DATABASE_URL, 'DATABASE_URL is required.');

	const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 10 });
	const id = randomUUID();
	const name = `visibility-cache-test-${id}`;
	const title = `VisibilityLink${id.replaceAll('-', '')}`;
	const items = (enabled) => [{ title, url: `/${name}`, enabled, items: [] }];
	const menuVisibility = (enabled) => ({ primary: enabled, __visibility_cache_test: id });
	let created = false;
	let createdSettings = false;
	try {
		const rows = await sql`insert into menus (key, name, items) values ('primary', ${name}, ${sql.json(items(true))})
			on conflict (key) do nothing returning key`;
		assert.equal(rows.length, 1, 'The isolated database must not contain a primary menu.');
		created = true;
		const settingRows = await sql`insert into settings (key, value) values ('menu_visibility', ${sql.json(menuVisibility(true))})
			on conflict (key) do nothing returning key`;
		assert.equal(settingRows.length, 1, 'The isolated database must not contain menu visibility settings.');
		createdSettings = true;
		const page = async () => {
			const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
			assert.equal(response.status, 200);
			return response.text();
		};
		assert.ok((await page()).includes(title), 'The visible link should appear.');
		await sql`update menus set items = ${sql.json(items(false))} where key = 'primary' and name = ${name}`;
		assert.ok(!(await page()).includes(title), 'The hidden link should disappear immediately.');
		await sql`update menus set items = ${sql.json(items(true))} where key = 'primary' and name = ${name}`;
		assert.ok((await page()).includes(title), 'The restored link should reappear immediately.');
		await sql`update settings set value = ${sql.json(menuVisibility(false))} where key = 'menu_visibility' and value ->> '__visibility_cache_test' = ${id}`;
		assert.ok(!(await page()).includes(title), 'A hidden menu should disappear immediately.');
		await sql`update settings set value = ${sql.json(menuVisibility(true))} where key = 'menu_visibility' and value ->> '__visibility_cache_test' = ${id}`;
		assert.ok((await page()).includes(title), 'A restored menu should reappear immediately.');
	} finally {
		if (created) await sql`delete from menus where key = 'primary' and name = ${name}`;
		if (createdSettings) await sql`delete from settings where key = 'menu_visibility' and value ->> '__visibility_cache_test' = ${id}`;
		await sql.end();
	}
});

test('hidden menu and parent do not block legal pages', { skip: !baseUrl }, async () => {
	const url = new URL(baseUrl);
	assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'The test server must be local.');
	assert.equal(process.env.VISIBILITY_TEST_ISOLATED, 'true', 'Use an isolated staging database.');
	assert.ok(process.env.DATABASE_URL, 'DATABASE_URL is required.');

	const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 10 });
	const id = randomUUID();
	const slug = `visibility-legal-parent-${id}`;
	const menuKey = `visibility-legal-test-${id}`;
	let pageIds = [];
	let createdMenu = false;
	try {
		pageIds = await sql.begin(async (tx) => {
			const [parent] = await tx`insert into pages (slug, title, status) values (${slug}, 'Legal test parent', 'published') returning id`;
			const legal = await tx`insert into pages (slug, title, status, parent_id) values
				('privacy-policy', 'Privacy policy test', 'published', ${parent.id}),
				('terms-conditions', 'Terms test', 'published', ${parent.id}) returning id`;
			return [parent.id, ...legal.map((page) => page.id)];
		});
		const items = [slug, 'privacy-policy', 'terms-conditions'].map((path) => ({
			title: path, url: `/${path}`, enabled: false, items: []
		}));
		await sql`insert into menus (key, name, items) values (${menuKey}, 'Legal visibility test', ${sql.json(items)})`;
		createdMenu = true;
		for (const [path, status] of [[slug, 404], ['privacy-policy', 200], ['terms-conditions', 200]]) {
			const response = await fetch(new URL(`/${path}`, url), { signal: AbortSignal.timeout(60000) });
			assert.equal(response.status, status, `Unexpected status for /${path}`);
		}
	} finally {
		if (createdMenu) await sql`delete from menus where key = ${menuKey}`;
		if (pageIds.length) {
			await sql`delete from pages where id = any(${pageIds.slice(1)}::uuid[])`;
			await sql`delete from pages where id = ${pageIds[0]}`;
		}
		await sql.end();
	}
});
