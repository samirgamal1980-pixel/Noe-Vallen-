import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';
import { sendStockAlerts } from '$lib/server/forms.js';
import { cleanHtml, str, cents, strictCents, refresh } from '$lib/server/admin.js';
import { slugify } from '$lib/util.js';

const UUID = /^[0-9a-f-]{36}$/;

export async function load({ params }) {
	const s = await settings();
	const [cats, all, colours] = await Promise.all([
		sql`with recursive t as (select id, slug, title, parent_id, title::text as label from categories where parent_id is null
			union all select c.id, c.slug, c.title, c.parent_id, t.label || ' › ' || c.title from categories c join t on c.parent_id = t.id) select id, label from t order by label`,
		sql`select id, title from products where id::text <> ${params.id} order by title`,
		sql`select name, hex from colours order by sort, name`
	]);
	const base = { cats, all, colours, filters: s.site.filters };
	if (params.id === 'new') return { ...base, p: { id: null, title: '', slug: '', status: 'draft', summary: '', description: '', details: [], fit_note: '', care: '', attributes: {}, price: 0, cost_price: null, compare_at: null, primary_category_id: null, seo_title: '', seo_description: '', sort: 0, translations: { ar: {} } }, images: [], variants: [], categories: [], look: [], related: [] };
	const [p] = await sql`select * from products where id = ${params.id}`.catch(() => []);
	if (!p) error(404, 'Product not found');
	const [images, variants, pc, links] = await Promise.all([
		sql`select pi.colour, m.id, m.path, m.width, m.height, m.widths, m.alt from product_images pi join media m on m.id = pi.media_id where pi.product_id = ${p.id} order by pi.sort`,
		sql`select id, colour, size, sku, price, cost_price, stock, reserved from variants where product_id = ${p.id} order by sort, size`,
		sql`select category_id from product_categories where product_id = ${p.id}`,
		sql`select linked_id, kind from product_links where product_id = ${p.id} order by sort`
	]);
	return {
		...base,
		p,
		images: images.map((i) => ({ media: { id: i.id, path: i.path, width: i.width, height: i.height, widths: i.widths, alt: i.alt }, colour: i.colour || '' })),
		variants: variants.map((v) => ({
			...v,
			ar_colour: p.translations?.ar?.colours?.[v.colour] || '',
			price: v.price == null ? '' : (v.price / 100).toString(),
			cost_price: v.cost_price == null ? '' : (v.cost_price / 100).toString()
		})),
		categories: pc.map((c) => c.category_id),
		look: links.filter((l) => l.kind === 'look').map((l) => l.linked_id),
		related: links.filter((l) => l.kind === 'related').map((l) => l.linked_id)
	};
}

export const actions = {
	save: async ({ request, params }) => {
		const f = await request.formData();
		const s = await settings();
		let extra;
		try {
			extra = JSON.parse(String(f.get('extra') || '{}'));
		} catch {
			return fail(422, { message: 'The form could not be read. Reload the page and try again.' });
		}
		const title = str(f, 'title', 200);
		if (!title) return fail(422, { message: 'Give the product a name.' });
		const slug = slugify(str(f, 'slug', 100) || title);
		const price = cents(f.get('price'));
		if (price === null || price < 0) return fail(422, { message: 'Enter the price, for example 390 or 390.50.' });
		const costRaw = str(f, 'cost_price', 50);
		const costPrice = costRaw ? strictCents(costRaw) : null;
		if (costRaw && (costPrice === null || costPrice < 0)) return fail(422, { message: 'Enter a valid product cost, or leave it blank if it is not known.' });
		const compare = cents(f.get('compare_at'));
		if ((extra.variants || []).some((v) => {
			const raw = String(v.cost_price ?? '').trim();
			const cost = raw ? strictCents(raw) : null;
			return raw && (cost === null || cost < 0);
		})) return fail(422, { message: 'Enter valid costs for each variant, or leave unknown costs blank.' });
		const attributes = {};
		for (const flt of s.site.filters) {
			const v = str(f, 'attr_' + flt.key, 400).split(',').map((x) => x.trim()).filter(Boolean);
			if (v.length) attributes[flt.key] = v;
		}
		const variants = (extra.variants || []).map((v, i) => ({ id: UUID.test(v.id || '') ? v.id : null, colour: String(v.colour || '').trim().slice(0, 60), size: String(v.size || '').trim().slice(0, 30), sku: String(v.sku || '').trim().slice(0, 80) || null, price: v.price === '' || v.price == null ? null : cents(v.price), cost_price: String(v.cost_price ?? '').trim() ? strictCents(v.cost_price) : null, stock: Math.max(0, parseInt(v.stock, 10) || 0), sort: i }));
		const arabicAttributes = {};
		const arabicColours = {};
		for (const flt of s.site.filters) {
			const values = str(f, 'ar_attr_' + flt.key, 400).split(',').map((x) => x.trim()).filter(Boolean);
			if (values.length) arabicAttributes[flt.key] = values;
		}
		for (const variant of extra.variants || []) {
			const colour = String(variant.colour || '').trim().slice(0, 60);
			const label = String(variant.ar_colour || '').trim().slice(0, 60);
			if (colour && label) arabicColours[colour] = label;
		}
		const keys = variants.map((v) => v.colour.toLowerCase() + '|' + v.size.toLowerCase());
		if (new Set(keys).size !== keys.length) return fail(422, { message: 'Two variants have the same colour and size.' });
		const status = ['active', 'draft', 'archived'].includes(f.get('status')) ? f.get('status') : 'draft';
		if (status === 'active' && !variants.length) return fail(422, { message: 'Add at least one variant (a size, or a colour) before putting the product on sale.' });
		const cats = (extra.categories || []).filter((x) => UUID.test(x));
		const primary = UUID.test(str(f, 'primary')) ? str(f, 'primary') : cats[0] || null;
		const v = {
			title, slug, status, price, cost_price: costPrice, compare_at: compare && compare > price ? compare : null,
			summary: str(f, 'summary', 400) || null, description: cleanHtml(str(f, 'description', 20000)),
			details: str(f, 'details', 4000).split('\n').map((x) => x.trim()).filter(Boolean), fit_note: str(f, 'fit_note', 600) || null, care: str(f, 'care', 600) || null,
			seo_title: str(f, 'seo_title', 200) || null, seo_description: str(f, 'seo_description', 400) || null, sort: parseInt(f.get('sort'), 10) || 0,
			translations: { ar: {
				title: str(f, 'ar_title', 200), summary: str(f, 'ar_summary', 400), description: cleanHtml(str(f, 'ar_description', 20000)),
				details: str(f, 'ar_details', 4000).split('\n').map((x) => x.trim()).filter(Boolean),
				fit_note: str(f, 'ar_fit_note', 600), care: str(f, 'ar_care', 600),
				seo_title: str(f, 'ar_seo_title', 200), seo_description: str(f, 'ar_seo_description', 400),
				attributes: arabicAttributes, colours: arabicColours
			} }
		};
		let id = params.id;
		try {
			await sql.begin(async (tx) => {
				if (id === 'new') {
					[{ id }] = await tx`insert into products (title, slug, status, price, cost_price, compare_at, summary, description, details, fit_note, care, attributes, primary_category_id, seo_title, seo_description, sort, translations)
						values (${v.title}, ${v.slug}, ${v.status}, ${v.price}, ${v.cost_price}, ${v.compare_at}, ${v.summary}, ${v.description}, ${v.details}, ${v.fit_note}, ${v.care}, ${tx.json(attributes)}, ${primary}, ${v.seo_title}, ${v.seo_description}, ${v.sort}, ${tx.json(v.translations)}) returning id`;
				} else {
					await tx`update products set title = ${v.title}, slug = ${v.slug}, status = ${v.status}, price = ${v.price}, cost_price = ${v.cost_price}, compare_at = ${v.compare_at}, summary = ${v.summary}, description = ${v.description},
						details = ${v.details}, fit_note = ${v.fit_note}, care = ${v.care}, attributes = ${tx.json(attributes)}, primary_category_id = ${primary}, seo_title = ${v.seo_title},
						seo_description = ${v.seo_description}, sort = ${v.sort}, translations = ${tx.json(v.translations)}, updated_at = now() where id = ${id}`;
				}
				const keep = variants.filter((x) => x.id).map((x) => x.id);
				await tx`delete from variants where product_id = ${id} and not (id = any(${keep}))`;
				// park existing combinations so a swap of two sizes does not clash
				await tx`update variants set colour = colour || '#' || id, size = size || '#' where product_id = ${id}`;
				for (const x of variants) {
					if (x.id) {
						const [updated] = await tx`update variants set colour = ${x.colour}, size = ${x.size}, sku = ${x.sku}, price = ${x.price}, cost_price = ${x.cost_price}, stock = ${x.stock}, sort = ${x.sort}
							where id = ${x.id} and product_id = ${id} and reserved <= ${x.stock} returning id`;
						if (!updated) throw Object.assign(new Error('A variant no longer exists or its on-hand stock is below the quantity reserved for pending orders.'), { code: 'NV_STOCK_RESERVED' });
					}
					else await tx`insert into variants (product_id, colour, size, sku, price, cost_price, stock, sort) values (${id}, ${x.colour}, ${x.size}, ${x.sku}, ${x.price}, ${x.cost_price}, ${x.stock}, ${x.sort})`;
				}
				await tx`delete from product_images where product_id = ${id}`;
				for (const [i, im] of (extra.images || []).entries()) if (UUID.test(im.media?.id || '')) await tx`insert into product_images (product_id, media_id, colour, sort) values (${id}, ${im.media.id}, ${String(im.colour || '').trim() || null}, ${i})`;
				await tx`delete from product_categories where product_id = ${id}`;
				for (const c of cats) await tx`insert into product_categories (product_id, category_id) values (${id}, ${c}) on conflict do nothing`;
				await tx`delete from product_links where product_id = ${id}`;
				for (const kind of ['look', 'related']) for (const [i, l] of (extra[kind] || []).filter((x) => UUID.test(x) && x !== id).entries()) await tx`insert into product_links (product_id, linked_id, kind, sort) values (${id}, ${l}, ${kind}, ${i}) on conflict do nothing`;
			});
		} catch (e) {
			if (e.code === '23505') return fail(422, { message: 'Another product already uses this address.' });
			if (e.code === '23503' || e.code === '23514' || e.code === 'NV_STOCK_RESERVED') return fail(409, { message: 'A variant cannot be removed or set below its reserved quantity while an unpaid order is open. Cancel the order or adjust the stock after it is resolved.' });
			throw e;
		}
		refresh();
		sendStockAlerts().catch(() => {});
		if (params.id === 'new') redirect(303, `/admin/products/${id}?saved=1`);
		return { saved: true };
	},
	duplicate: async ({ params }) => {
		const [p] = await sql`select * from products where id = ${params.id}`;
		const [n] = await sql`insert into products (title, slug, status, price, cost_price, compare_at, summary, description, details, fit_note, care, attributes, primary_category_id, sort, translations)
			values (${p.title + ' (copy)'}, ${p.slug + '-copy-' + Date.now().toString(36)}, 'draft', ${p.price}, ${p.cost_price}, ${p.compare_at}, ${p.summary}, ${p.description}, ${p.details}, ${p.fit_note}, ${p.care}, ${sql.json(p.attributes)}, ${p.primary_category_id}, ${p.sort}, ${sql.json(p.translations || {})}) returning id`;
		await sql`insert into variants (product_id, colour, size, price, cost_price, stock, sort) select ${n.id}, colour, size, price, cost_price, 0, sort from variants where product_id = ${p.id}`;
		await sql`insert into product_images (product_id, media_id, colour, sort) select ${n.id}, media_id, colour, sort from product_images where product_id = ${p.id}`;
		await sql`insert into product_categories select ${n.id}, category_id from product_categories where product_id = ${p.id}`;
		redirect(303, `/admin/products/${n.id}`);
	},
	delete: async ({ params }) => {
		const [{ n }] = await sql`select count(*)::int as n from order_items where product_id = ${params.id}`;
		if (n) {
			await sql`update products set status = 'archived', updated_at = now() where id = ${params.id}`;
			refresh();
			return fail(409, { message: 'This product is in past orders, so it was archived instead of deleted. Archived products are hidden from the shop.' });
		}
		await sql`delete from products where id = ${params.id}`;
		refresh();
		redirect(303, '/admin/products');
	}
};
