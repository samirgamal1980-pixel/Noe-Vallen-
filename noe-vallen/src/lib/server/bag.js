// The shopping bag lives in a cookie as [[variant id, quantity], …]. Prices and stock are
// always read from the database, so the cookie cannot change what anything costs.
import { sql } from './db.js';
import { cards } from './catalog.js';
import { preferredLanguage } from '$lib/languages.js';
import { localizedRecord } from '$lib/localization.js';
import { visibleProduct } from './storefront-visibility.js';

const NAME = 'nv_bag';
const MAX_LINES = 40;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readBag(cookies) {
	try {
		const raw = JSON.parse(cookies.get(NAME) || '[]');
		return Array.isArray(raw)
			? raw.filter((l) => Array.isArray(l) && UUID.test(l[0]) && Number.isInteger(l[1]) && l[1] > 0).slice(0, MAX_LINES)
			: [];
	} catch {
		return [];
	}
}

export function writeBag(cookies, lines) {
	const clean = lines.filter((l) => l[1] > 0).slice(0, MAX_LINES);
	if (!clean.length) cookies.delete(NAME, { path: '/' });
	else cookies.set(NAME, JSON.stringify(clean), { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 });
	// A readable flag, so cached pages know to fetch the bag fresh.
	if (clean.length) cookies.set('nv_has_bag', '1', { path: '/', httpOnly: false, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 });
	else cookies.delete('nv_has_bag', { path: '/' });
}

async function variantsFor(ids, language = 'en') {
	if (!ids.length) return [];
	const rows = await sql`select v.id, v.product_id, v.colour, v.size, v.sku, v.stock - v.reserved as stock, coalesce(v.price, p.price)::int as price,
			p.title, p.slug, p.status, p.translations, not (${visibleProduct()}) as visibility_hidden,
			(select json_build_object('id', m.id, 'path', m.path, 'width', m.width, 'height', m.height, 'widths', m.widths, 'alt', m.alt)
				from product_images pi join media m on m.id = pi.media_id
				where pi.product_id = p.id and (pi.colour is null or lower(pi.colour) = lower(v.colour))
				order by (lower(coalesce(pi.colour, '')) = lower(v.colour)) desc, pi.sort limit 1) as image
		from variants v join products p on p.id = v.product_id where v.id = any(${ids})`;
	return rows.map((row) => {
		const localized = localizedRecord(row, language, ['title']);
		return {
			...localized,
			colour: language === 'ar' ? localized.translations?.ar?.colours?.[row.colour] || row.colour : row.colour
		};
	});
}

/** The bag with prices, images and "complete the look" suggestions. */
export async function bagView(cookies, { recs = true } = {}) {
	const raw = readBag(cookies);
	const language = preferredLanguage(cookies.get('nv_language'));
	const rows = await variantsFor(raw.map((l) => l[0]), language);
	const by = new Map(rows.map((r) => [r.id, r]));
	const lines = [];
	const retained = [];
	for (const [id, qty] of raw) {
		const v = by.get(id);
		if (!v || v.status !== 'active') continue;
		retained.push([id, qty]);
		if (v.visibility_hidden) continue;
		lines.push({
			key: id,
			product_id: v.product_id,
			title: v.title,
			url: `/products/${v.slug}`,
			colour: v.colour,
			size: v.size,
			sku: v.sku,
			image: v.image,
			unit: v.price,
			qty,
			total: v.price * qty,
			stock: v.stock,
			problem: v.stock <= 0 ? 'This size is now sold out.' : qty > v.stock ? `Only ${v.stock} left in this size.` : ''
		});
	}
	if (retained.length !== raw.length) writeBag(cookies, retained);
	const count = lines.reduce((n, l) => n + l.qty, 0);
	const subtotal = lines.reduce((n, l) => n + l.total, 0);
	let look = [];
	if (recs && lines.length) {
		const inBag = new Set(lines.map((l) => l.product_id));
		const links = await sql`select linked_id from product_links where kind = 'look' and product_id = any(${[...inBag]}) order by sort`;
		look = await cards(links.map((l) => l.linked_id).filter((id) => !inBag.has(id)).slice(0, 2), language);
	}
	return { lines, count, subtotal, look };
}

export class BagError extends Error {}

/** Add a variant, or set its quantity (0 removes it). */
export async function changeBag(cookies, variantId, qty, mode) {
	if (!UUID.test(String(variantId))) throw new BagError('Choose a size first.');
	const lines = readBag(cookies);
	const [v] = await variantsFor([variantId]);
	const i = lines.findIndex((l) => l[0] === variantId);
	if (mode === 'set' && qty <= 0) {
		if (i >= 0) lines.splice(i, 1);
		writeBag(cookies, lines);
		return;
	}
	if (!v || v.status !== 'active' || v.visibility_hidden) throw new BagError('This piece is no longer available.');
	if (v.stock <= 0) throw new BagError('This size is sold out.');
	const now = i >= 0 ? lines[i][1] : 0;
	let want = mode === 'add' ? now + qty : qty;
	if (want > v.stock) {
		if (now >= v.stock) throw new BagError(v.stock === 1 ? 'Only 1 left in this size, and it is already in your bag.' : `Only ${v.stock} left in this size, and they are already in your bag.`);
		want = v.stock;
	}
	want = Math.min(want, 20);
	if (i >= 0) lines[i][1] = want;
	else lines.unshift([variantId, want]);
	if (lines.length > MAX_LINES) throw new BagError('Your bag is full. Check out or remove a piece first.');
	writeBag(cookies, lines);
}
