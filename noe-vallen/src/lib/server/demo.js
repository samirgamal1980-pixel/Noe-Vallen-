// Demo content: 29 products, collections, pages, menus, journal stories and photographs,
// imported in small steps from demo/ and removable in one go. Everything is marked is_demo.
import fs from 'node:fs';
import path from 'node:path';
import { sql } from './db.js';
import { saveImage, deleteImage } from './images.js';
import { settings, saveSettings, forget } from './settings.js';
import { forgetSite } from './site.js';
import { forgetCounts, forgetColours } from './catalog.js';

const DIR = path.resolve(process.env.NV_DEMO_DIR || 'demo');
const PER_STEP = 8;

let cached;
export function demoData() {
	cached ||= JSON.parse(fs.readFileSync(path.join(DIR, 'demo.json'), 'utf8'));
	return cached;
}
export const demoAvailable = () => fs.existsSync(path.join(DIR, 'demo.json'));

function files(d) {
	const set = new Set();
	const walk = (v) => {
		if (Array.isArray(v)) v.forEach(walk);
		else if (v && typeof v === 'object') v.$image ? set.add(v.$image) : Object.values(v).forEach(walk);
	};
	d.products.forEach((p) => p.images.forEach((i) => set.add(i.file)));
	d.categories.forEach((c) => c.image && set.add(c.image));
	d.posts.forEach((p) => p.cover && set.add(p.cover));
	d.pages.forEach((p) => walk(p.sections));
	Object.values(d.stories || {}).forEach((f) => set.add(f));
	return [...set].sort();
}

async function mediaByName() {
	const rows = await sql`select id, path, width, height, widths, alt, name from media where is_demo`;
	return new Map(rows.map((r) => [r.name, { id: r.id, path: r.path, width: r.width, height: r.height, widths: r.widths, alt: r.alt }]));
}

/** Run one step. Returns { next, message } — next is null when finished. */
export async function importStep(step) {
	const d = demoData();
	const all = files(d);
	if (step === 'start') return { next: 'images:0', message: `Adding ${all.length} photographs` };
	if (step.startsWith('images:')) {
		const from = parseInt(step.slice(7), 10) || 0;
		const have = await mediaByName();
		for (const f of all.slice(from, from + PER_STEP)) {
			if (have.has(f)) continue;
			const buf = fs.readFileSync(path.join(DIR, 'images', f));
			await saveImage(buf, { name: f, alt: d.alts?.[f] || '', folder: 'demo', demo: true });
		}
		const to = from + PER_STEP;
		return to < all.length ? { next: `images:${to}`, message: `Photographs: ${Math.min(to, all.length)} of ${all.length}` } : { next: 'catalog', message: 'Photographs added' };
	}
	const m = await mediaByName();
	const img = (f) => (f ? m.get(f) || null : null);
	if (step === 'catalog') {
		for (const c of d.colours) await sql`insert into colours (slug, name, hex, sort) values (${c.slug}, ${c.name}, ${c.hex}, ${c.sort}) on conflict (slug) do nothing`;
		for (const c of d.categories)
			await sql`insert into categories (slug, title, kind, intro, sort, image_id, is_demo) values (${c.slug}, ${c.title}, ${c.kind}, ${c.intro || null}, ${c.sort}, ${img(c.image)?.id || null}, true) on conflict (slug) do nothing`;
		for (const c of d.categories.filter((c) => c.parent))
			await sql`update categories set parent_id = (select id from categories where slug = ${c.parent}) where slug = ${c.slug} and is_demo and parent_id is null`;
		for (const p of d.products) {
			const [row] = await sql`insert into products (slug, title, status, summary, description, details, fit_note, care, attributes, price, primary_category_id, sort, is_demo)
				values (${p.slug}, ${p.title}, 'active', ${p.summary}, ${p.description}, ${p.details}, ${p.fit_note || null}, ${p.care || null}, ${sql.json(p.attributes)}, ${p.price},
					(select id from categories where slug = ${p.primary}), ${p.sort}, true)
				on conflict (slug) do nothing returning id`;
			if (!row) continue;
			for (const [i, v] of p.variants.entries())
				await sql`insert into variants (product_id, colour, size, sku, stock, sort) values (${row.id}, ${v.colour}, ${v.size}, ${v.sku}, ${v.stock}, ${i}) on conflict do nothing`;
			for (const [i, im] of p.images.entries()) {
				const media = img(im.file);
				if (!media) continue;
				if (im.alt) await sql`update media set alt = ${im.alt} where id = ${media.id}`;
				await sql`insert into product_images (product_id, media_id, colour, sort) values (${row.id}, ${media.id}, ${im.colour}, ${i})`;
			}
			await sql`insert into product_categories (product_id, category_id) select ${row.id}, id from categories where slug = any(${p.categories}) on conflict do nothing`;
		}
		for (const p of d.products)
			for (const [i, l] of p.look.entries())
				await sql`insert into product_links (product_id, linked_id, kind, sort) select a.id, b.id, 'look', ${i} from products a, products b where a.slug = ${p.slug} and b.slug = ${l} and a.is_demo on conflict do nothing`;
		forgetCounts();
		forgetColours();
		return { next: 'content', message: `${d.products.length} products and ${d.categories.length} collections added` };
	}
	if (step === 'content') {
		const fill = (v) => {
			if (Array.isArray(v)) return v.map(fill);
			if (v && typeof v === 'object') return v.$image ? img(v.$image) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)]));
			return v;
		};
		for (const p of d.pages)
			await sql`insert into pages (slug, title, template, sections, body, seo_description, is_demo) values (${p.slug}, ${p.title}, ${p.template}, ${sql.json(fill(p.sections))}, ${p.body}, ${p.seo_description}, true)
				on conflict (slug) do nothing`;
		for (const p of d.posts)
			await sql`insert into posts (slug, title, excerpt, body, cover_id, published_at, is_demo) values (${p.slug}, ${p.title}, ${p.excerpt}, ${p.body}, ${img(p.cover)?.id || null}, ${p.date + 'T09:00:00Z'}, true)
				on conflict (slug) do nothing`;
		for (const [key, menu] of Object.entries(d.menus))
			await sql`insert into menus (key, name, items) values (${key}, ${menu.name}, ${sql.json(menu.items)}) on conflict (key) do nothing`;
		const s = await settings();
		const stories = s.site.stories.map((st, i) => ({ ...st, image: st.image || img(d.stories?.[`story${i + 1}_image`]) }));
		await saveSettings('site', { ...(await rawSite()), stories });
		await saveSettings('demo', { imported_at: new Date().toISOString() });
		forget();
		forgetSite();
		forgetCounts();
		return { next: null, message: 'The demo is ready.' };
	}
	throw new Error('Unknown step');
}

async function rawSite() {
	const [r] = await sql`select value from settings where key = 'site'`;
	return r?.value || {};
}

/** Remove the demo. withPages: also its pages and menus (leave them if you have edited them). */
export async function removeDemo({ withPages = false } = {}) {
	await sql`delete from products where is_demo`;
	await sql`delete from posts where is_demo`;
	// collections go when nothing else uses them
	await sql`delete from categories c where c.is_demo and not exists (select 1 from product_categories pc where pc.category_id = c.id)
		and not exists (select 1 from categories x where x.parent_id = c.id and not x.is_demo)`;
	if (withPages) {
		await sql`delete from pages where is_demo`;
		const d = demoAvailable() ? demoData() : { menus: {} };
		for (const k of Object.keys(d.menus)) await sql`delete from menus where key = ${k}`;
	}
	// the photographs beside the main menu are demo photographs too
	if (withPages) {
		const s = await rawSite();
		const demo = new Set((await sql`select id from media where is_demo`).map((r) => r.id));
		if (s.stories) await saveSettings('site', { ...s, stories: s.stories.map((st) => ({ ...st, image: st.image && demo.has(st.image.id) ? null : st.image })) });
	}
	// photographs still used by a page, a section or the settings are kept
	const [{ t }] = await sql`select coalesce(string_agg(sections::text, ' '), '') as t from pages`;
	const site = JSON.stringify(await rawSite());
	const media = await sql`select id from media m where is_demo
		and not exists (select 1 from product_images pi where pi.media_id = m.id)
		and not exists (select 1 from categories c where c.image_id = m.id)
		and not exists (select 1 from posts p where p.cover_id = m.id)`;
	let n = 0;
	for (const r of media) {
		if (t.includes(r.id) || site.includes(r.id)) continue;
		await deleteImage(r.id);
		n++;
	}
	await sql`delete from settings where key = 'demo'`;
	forget();
	forgetSite();
	forgetCounts();
	return n;
}
