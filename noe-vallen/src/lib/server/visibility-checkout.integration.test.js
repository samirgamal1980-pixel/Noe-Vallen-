import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { createServer } from 'vite';

const enabled = process.env.VISIBILITY_TEST_ISOLATED === 'true';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('checkout and visibility edits serialize in both orders', { skip: !enabled, timeout: 120000 }, async () => {
	assert.equal(process.env.STOREFRONT_VISIBILITY_ENABLED, 'true');
	assert.ok(process.env.DATABASE_URL);
	const options = { max: 1, prepare: false, connect_timeout: 10 };
	const setup = postgres(process.env.DATABASE_URL, options);
	const editor = postgres(process.env.DATABASE_URL, options);
	const blocker = postgres(process.env.DATABASE_URL, options);
	const suffix = randomUUID();
	const slug = `visibility-checkout-${suffix}`;
	const email = `${slug}@example.test`;
	const menuKey = `visibility-checkout-${suffix}`;
	const items = (enabled) => [{ title: 'Checkout test', url: `/collections/${slug}`, enabled, items: [] }];
	let server;
	let appSql;
	let editing = false;
	let blocking = false;
	let checkout;
	let edit;
	const waitForLock = async (mode, granted) => {
		for (let n = 0; n < 150; n++) {
			const [row] = await setup`select exists (
				select 1 from pg_locks where locktype = 'advisory'
				and classid = 171471325 and objid = 2 and mode = ${mode} and granted = ${granted}
			) as found`;
			if (row.found) return;
			await delay(200);
		}
		throw new Error(`Timed out waiting for ${mode} advisory lock.`);
	};
	try {
		const fixture = await setup.begin(async (tx) => {
			const [category] = await tx`insert into categories (slug, title) values (${slug}, 'Checkout visibility test') returning id`;
			const [product] = await tx`insert into products (slug, title, status, price, primary_category_id)
				values (${slug}, 'Checkout visibility test', 'active', 100, ${category.id}) returning id`;
			const [variant] = await tx`insert into variants (product_id, colour, size, stock)
				values (${product.id}, 'Test', 'One', 2) returning id`;
			await tx`insert into menus (key, name, items) values (${menuKey}, 'Checkout visibility test', ${tx.json(items(true))})`;
			return { product: product.id, variant: variant.id };
		});
		server = await createServer({ mode: 'staging', appType: 'custom', server: { middlewareMode: true } });
		const orders = await server.ssrLoadModule('/src/lib/server/orders.js');
		const { settings } = await server.ssrLoadModule('/src/lib/server/settings.js');
		appSql = (await server.ssrLoadModule('/src/lib/server/db.js')).sql;
		const config = await settings();
		const country = config.shipping.countries[0];
		const rate = (await orders.shippingRates(country, 100))[0];
		assert.ok(country && rate, 'A staging shipping country and rate are required.');
		const bag = {
			subtotal: 100,
			lines: [{ key: fixture.variant, product_id: fixture.product, title: 'Checkout visibility test', colour: 'Test', size: 'One', qty: 1, unit: 100 }]
		};
		const form = { email, country, shipping: rate.id, name: 'Test', line1: 'Test', line2: '', postcode: '1234', city: 'Test', region: '' };
		const placeOrder = () => orders.createShopOrder({ bag, f: form, user: null, currency: config.site.currency });

		await editor.unsafe('begin');
		editing = true;
		await editor`update menus set items = ${editor.json(items(false))} where key = ${menuKey}`;
		checkout = placeOrder().then((value) => ({ value }), (error) => ({ error }));
		await waitForLock('ShareLock', false);
		await editor.unsafe('commit');
		editing = false;
		const blockedOrder = await checkout;
		checkout = null;
		assert.ok(blockedOrder.error instanceof orders.OrderError, 'A product hidden before checkout must be rejected.');

		await setup`update menus set items = ${setup.json(items(true))} where key = ${menuKey}`;
		await blocker.unsafe('begin');
		blocking = true;
		await blocker`select id from variants where id = ${fixture.variant} for update`;
		checkout = placeOrder().then((value) => ({ value }), (error) => ({ error }));
		await waitForLock('ShareLock', true);
		await editor.unsafe('begin');
		editing = true;
		edit = editor`update menus set items = ${editor.json(items(false))} where key = ${menuKey}`.then(
			() => ({}), (error) => ({ error })
		);
		await waitForLock('ExclusiveLock', false);
		await blocker.unsafe('rollback');
		blocking = false;
		const acceptedOrder = await checkout;
		checkout = null;
		if (acceptedOrder.error) throw acceptedOrder.error;
		const edited = await edit;
		edit = null;
		if (edited.error) throw edited.error;
		await editor.unsafe('commit');
		editing = false;
		const [stock] = await setup`select reserved from variants where id = ${fixture.variant}`;
		assert.equal(stock.reserved, 1, 'The completed checkout must retain its stock reservation.');
	} finally {
		if (blocking) await blocker.unsafe('rollback');
		if (editing) {
			if (edit) await edit;
			await editor.unsafe('rollback');
		}
		if (checkout) await checkout;
		const rows = await setup`select id from orders where email = ${email}`;
		for (const row of rows) await setup`select public.nv_cancel_unpaid_shop_order(${row.id})`;
		await setup`delete from orders where email = ${email}`;
		await setup`delete from menus where key = ${menuKey}`;
		await setup`delete from products where slug = ${slug}`;
		await setup`delete from categories where slug = ${slug}`;
		if (appSql) await appSql.end({ timeout: 5 });
		if (server) await server.close();
		await Promise.all([setup.end(), editor.end(), blocker.end()]);
	}
});
