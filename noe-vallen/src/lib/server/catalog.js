// Catalogue queries: product cards, lists with filters, product pages, search suggestions.
import { sql } from './db.js';
import { settings } from './settings.js';
import { slugify } from '$lib/util.js';
import { localizedRecord } from '$lib/localization.js';
import { visibilityEnabled, visibleProduct, visibleCategory, visiblePost } from './storefront-visibility.js';

const MEDIA = () => sql`m.id, m.path, m.width, m.height, m.widths, m.alt`;
const media = (r) => (r && r.path ? { id: r.id, path: r.path, width: r.width, height: r.height, widths: r.widths, alt: r.alt || '' } : null);

let colourCache = null;
let colourAt = 0;
/** name (lower case) → { slug, name, hex } */
export async function colours() {
	if (colourCache && Date.now() - colourAt < 30000) return colourCache;
	const rows = await sql`select slug, name, hex, sort from colours order by sort, name`;
	colourCache = new Map(rows.map((r) => [r.name.toLowerCase(), r]));
	colourAt = Date.now();
	return colourCache;
}
export const forgetColours = () => (colourCache = null);
export const swatch = (map, name) => map.get(String(name).toLowerCase())?.hex || '#B9AF9F';

/** Product cards for these product ids, in the same order. Only active products. */
export async function cards(ids, language = 'en') {
	ids = [...new Set(ids.filter(Boolean))];
	if (!ids.length) return [];
	const [products, variants, images, map, s] = await Promise.all([
		sql`select p.id, p.slug, p.title, p.translations, p.price, p.compare_at from products p where p.id = any(${ids}) and p.status = 'active' and ${visibleProduct()}`,
		sql`select id, product_id, colour, size, price, stock - reserved as stock from variants where product_id = any(${ids}) order by sort, size`,
		sql`select pi.product_id, pi.colour, ${MEDIA()} from product_images pi join media m on m.id = pi.media_id where pi.product_id = any(${ids}) order by pi.sort`,
		colours(),
		settings()
	]);
	const by = new Map(products.map((p) => [p.id, p]));
	return ids
		.filter((id) => by.has(id))
		.map((id) => {
			const p = localizedRecord(by.get(id), language, ['title']);
			const vs = variants.filter((v) => v.product_id === id);
			const ims = images.filter((i) => i.product_id === id);
			return card(p, vs, ims, map, s.site.quick_add, language);
		});
}

function card(p, vs, ims, map, quick, language) {
	const names = [...new Set(vs.map((v) => v.colour).filter(Boolean))];
	const def = names[0] || '';
	const imgFor = (c) => media(ims.find((i) => i.colour && i.colour.toLowerCase() === c.toLowerCase())) || media(ims.find((i) => !i.colour)) || media(ims[0]);
	const first = def ? imgFor(def) : media(ims[0]);
	const second = media(ims.find((i) => i.id !== first?.id && (!i.colour || i.colour.toLowerCase() === def.toLowerCase())));
	const prices = vs.map((v) => v.price ?? p.price);
	const min = prices.length ? Math.min(...prices) : p.price;
	const max = prices.length ? Math.max(...prices) : p.price;
	const inStock = vs.length ? vs.some((v) => v.stock > 0) : false;
	return {
		id: p.id,
		slug: p.slug,
		url: `/products/${p.slug}`,
		title: p.title,
		price: min,
		from: max > min,
		compare_at: p.compare_at && p.compare_at > min ? p.compare_at : null,
		in_stock: inStock,
		quick: quick && inStock,
		image: first,
		image2: second,
		colours: names.map((n) => ({ name: n, label: language === 'ar' ? p.translations?.ar?.colours?.[n] || n : n, slug: slugify(n), hex: swatch(map, n), image: imgFor(n), url: `/products/${p.slug}?colour=${slugify(n)}` })),
		groups: (names.length ? names : ['']).map((c) => ({
			colour: c,
			slug: slugify(c),
			items: vs.filter((v) => !c || v.colour === c).map((v) => ({ id: v.id, label: v.size || (language === 'ar' ? p.translations?.ar?.colours?.[v.colour] || v.colour : v.colour) || 'Add to bag', ok: v.stock > 0 }))
		}))
	};
}

/** A category and the ids of it and every category below it. */
export async function category(slug, language = 'en') {
	const [c] = await sql`select c.* from categories c where c.slug = ${slug} and ${visibleCategory()}`;
	if (!c) return null;
	const rows = await sql`with recursive t as (select id from categories where id = ${c.id} union all select c.id from categories c join t on c.parent_id = t.id) select id from t`;
	const [img] = c.image_id ? await sql`select ${MEDIA()} from media m where m.id = ${c.image_id}` : [];
	return { ...localizedRecord(c, language, ['title', 'intro', 'description']), image: media(img), ids: rows.map((r) => r.id) };
}

/** Active products of a category (and those below it), newest arrangement first. */
export async function categoryProductIds(slug, limit = 8) {
	const c = await category(slug);
	if (!c) return [];
	const rows = await sql`select p.id from products p where p.status = 'active' and ${visibleProduct()}
		and exists (select 1 from product_categories pc where pc.product_id = p.id and pc.category_id = any(${c.ids}))
		order by p.sort, p.created_at desc limit ${limit}`;
	return rows.map((r) => r.id);
}

let countCache = null;
let countAt = 0;
/** slug → number of active products in the category and below it. */
export async function categoryCounts() {
	if (!visibilityEnabled() && countCache && Date.now() - countAt < 30000) return countCache;
	const rows = await sql`with recursive t as (
			select id, id as root from categories
			union all select c.id, t.root from categories c join t on c.parent_id = t.id)
		select c.slug, count(distinct p.id)::int as n from categories c
		join t on t.root = c.id
		left join product_categories pc on pc.category_id = t.id
		left join products p on p.id = pc.product_id and p.status = 'active' and ${visibleProduct()}
		where ${visibleCategory()} group by c.slug`;
	countCache = new Map(rows.map((r) => [r.slug, r.n]));
	countAt = Date.now();
	return countCache;
}
export const forgetCounts = () => (countCache = null);

/** Summary rows for listing and filtering. */
async function summaries(where, language) {
	return sql`select p.id, p.sort, p.created_at, p.attributes, p.title, p.description, p.translations,
			coalesce(min(coalesce(v.price, p.price)), p.price)::int as min_price,
			coalesce(max(coalesce(v.price, p.price)), p.price)::int as max_price,
			coalesce(array_remove(array_agg(distinct v.colour), ''), '{}') as colours,
			coalesce(array_remove(array_agg(distinct v.size), ''), '{}') as sizes,
			coalesce(bool_or(v.stock - v.reserved > 0), false) as in_stock,
			(select count(*)::int from order_items i join orders o on o.id = i.order_id where i.product_id = p.id and o.status in ('paid', 'shipped', 'completed')) as sold,
			(select string_agg(case when ${language === 'ar'} then coalesce(nullif(c.translations #>> '{ar,title}', ''), c.title) else c.title end, ' ')
				from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id) as cats
		from products p left join variants v on v.product_id = p.id
		where p.status = 'active' and ${visibleProduct()} and ${where}
		group by p.id`;
}

export const SORTS = [
	['featured', 'Featured'],
	['newest', 'Newest'],
	['bestselling', 'Bestselling'],
	['price-asc', 'Price: low to high'],
	['price-desc', 'Price: high to low']
];

const sizeRank = (s) => {
	const i = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'].indexOf(String(s).toUpperCase());
	return i >= 0 ? i : 50 + (parseFloat(s) || 0);
};

/**
 * A list of products with filters, sorting and pages.
 * where: { category } or { q }; params: the page's URLSearchParams.
 */
export async function list({ category: cat, q }, params, perPage = 24, language = 'en') {
	const s = await settings();
	const map = await colours();
	let rows;
	if (cat) {
		rows = await summaries(sql`exists (select 1 from product_categories pc where pc.product_id = p.id and pc.category_id = any(${cat.ids}))`, language);
	} else {
		rows = await summaries(sql`true`, language);
		const words = String(q || '').toLowerCase().split(/\s+/).filter((w) => w.length > 1).slice(0, 8);
		rows = rows.map((row) => ({
			...localizedRecord(row, language, ['title', 'description', 'attributes']),
			searchCopy: [row.title, row.description, row.translations?.ar?.title, row.translations?.ar?.description].filter(Boolean).join(' ')
		}));
		if (!words.length) rows = [];
		rows = rows.filter((r) => {
			const doc = [r.title, r.description, r.searchCopy, JSON.stringify(r.attributes), r.colours.join(' '), r.cats].join(' ').toLowerCase();
			return words.every((w) => doc.includes(w) || doc.includes(w.replace(/s$/, '')));
		});
	}
	// facets: colour, size, then the attributes chosen in settings
	const facetDefs = [
		{ key: 'colour', label: 'Colour' },
		{ key: 'size', label: 'Size' },
		...s.site.filters.map((filter) => ({
			...filter,
			label: language === 'ar' ? s.site.translations?.ar?.filters?.[filter.key] || filter.label : filter.label
		}))
	];
	const valuesOf = (r, key) => (key === 'colour' ? r.colours : key === 'size' ? r.sizes : [].concat(r.attributes?.[key] || [])).map(String);
	const chosen = {};
	for (const f of facetDefs) {
		const v = params.getAll(f.key).flatMap((x) => x.split(',')).filter(Boolean);
		if (v.length) chosen[f.key] = new Set(v);
	}
	const toCents = (v) => (v === null || v === '' || isNaN(+v) ? null : Math.round(+v * 100));
	const pmin = toCents(params.get('min'));
	const pmax = toCents(params.get('max'));
	const okPrice = (r) => (pmin === null || r.max_price >= pmin) && (pmax === null || r.min_price <= pmax);
	const okExcept = (r, skip) =>
		Object.entries(chosen).every(([k, set]) => k === skip || valuesOf(r, k).some((v) => set.has(slugify(v))));
	const facets = [];
	for (const f of facetDefs) {
		const vals = new Map();
		for (const r of rows) {
			for (const v of valuesOf(r, f.key)) {
				const slug = slugify(v);
				if (!slug) continue;
				const e = vals.get(slug) || { slug, name: v, count: 0, active: !!chosen[f.key]?.has(slug), hex: f.key === 'colour' ? swatch(map, v) : null };
				if (okPrice(r) && okExcept(r, f.key)) e.count++;
				vals.set(slug, e);
			}
		}
		if (!vals.size) continue;
		const list = [...vals.values()];
		list.sort((a, b) =>
			f.key === 'size'
				? sizeRank(a.name) - sizeRank(b.name)
				: f.key === 'colour'
					? (map.get(a.name.toLowerCase())?.sort ?? 99) - (map.get(b.name.toLowerCase())?.sort ?? 99) || a.name.localeCompare(b.name)
					: a.name.localeCompare(b.name)
		);
		facets.push({ key: f.key, label: f.label, values: list });
	}
	const top = rows.reduce((m, r) => Math.max(m, r.max_price), 0);
	let hits = rows.filter((r) => okPrice(r) && okExcept(r, null));
	const sort = SORTS.some(([k]) => k === params.get('sort')) ? params.get('sort') : 'featured';
	const by = {
		featured: (a, b) => a.sort - b.sort || b.created_at - a.created_at,
		newest: (a, b) => b.created_at - a.created_at,
		bestselling: (a, b) => b.sold - a.sold || a.sort - b.sort,
		'price-asc': (a, b) => a.min_price - b.min_price,
		'price-desc': (a, b) => b.min_price - a.min_price
	}[sort];
	hits.sort(by);
	const total = hits.length;
	const pages = Math.max(1, Math.ceil(total / perPage));
	const page = Math.min(pages, Math.max(1, parseInt(params.get('page') || '1', 10) || 1));
	const ids = hits.slice((page - 1) * perPage, page * perPage).map((r) => r.id);
	const active = Object.values(chosen).reduce((n, set) => n + set.size, 0) + (pmin !== null || pmax !== null ? 1 : 0);
	return {
		products: await cards(ids, language),
		total,
		page,
		pages,
		sort,
		facets,
		active,
		price: { min: pmin === null ? null : pmin / 100, max: pmax === null ? null : pmax / 100, top: Math.ceil(top / 100) },
		all: rows.length
	};
}

/** Everything the product page shows. */
export async function product(slug, { preview = false, language = 'en' } = {}) {
	const [source] = await sql`select p.* from products p where p.slug = ${slug} and (p.status = 'active' or ${preview}) and ${visibleProduct()}`;
	const p = localizedRecord(source, language, ['title', 'summary', 'description', 'details', 'fit_note', 'care', 'seo_title', 'seo_description', 'attributes']);
	if (!p) return null;
	const [variants, images, cats, links, reviews, map] = await Promise.all([
		sql`select id, colour, size, sku, coalesce(price, ${p.price})::int as price, stock - reserved as stock from variants where product_id = ${p.id} order by sort, size`,
		sql`select pi.colour, ${MEDIA()} from product_images pi join media m on m.id = pi.media_id where pi.product_id = ${p.id} order by pi.sort`,
		sql`with recursive up as (
				select c.id, c.slug, c.title, c.translations, c.parent_id, c.kind, 0 as d, c.id as start from categories c join product_categories pc on pc.category_id = c.id where pc.product_id = ${p.id}
				union all select c.id, c.slug, c.title, c.translations, c.parent_id, c.kind, up.d + 1, up.start from categories c join up on c.id = up.parent_id)
			select * from up`,
		sql`select linked_id, kind from product_links where product_id = ${p.id} order by sort`,
		sql`select rating, title, body, author_name, created_at from reviews where product_id = ${p.id} and status = 'published' order by created_at desc limit 50`,
		colours()
	]);
	const localizedCats = cats.map((cat) => localizedRecord(cat, language, ['title']));
	// department (women or men) for the size guide and the breadcrumb
	const dept = localizedCats.find((c) => c.slug === 'men') ? 'men' : 'women';
	const own = localizedCats.filter((c) => c.d === 0);
	const depth = (id) => Math.max(...cats.filter((c) => c.start === id).map((c) => c.d));
	const best = own.find((c) => c.id === p.primary_category_id) || own.filter((c) => c.kind !== 'collection').sort((a, b) => depth(b.id) - depth(a.id))[0];
	const deptCat = localizedCats.find((c) => c.slug === dept);
	const trail = [];
	if (deptCat) trail.push([deptCat.title, `/${dept}`]);
	if (best && best.slug !== dept) trail.push([best.title, `/collections/${best.slug}`]);
	trail.push([p.title]);
	const look = links.filter((l) => l.kind === 'look').map((l) => l.linked_id);
	let related = links.filter((l) => l.kind === 'related').map((l) => l.linked_id);
	if (!related.length && best) related = (await categoryProductIds(best.slug, 9)).filter((id) => id !== p.id && !look.includes(id)).slice(0, 4);
	const colourNames = [...new Set(variants.map((v) => v.colour).filter(Boolean))];
	const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
	return {
		product: p,
		variants,
		images: images.map((i) => ({ ...media(i), colour: i.colour || '' })),
		colours: colourNames.map((n) => ({ name: n, label: language === 'ar' ? p.translations?.ar?.colours?.[n] || n : n, slug: slugify(n), hex: swatch(map, n) })),
		sizes,
		dept,
		trail,
		look: await cards(look.slice(0, 4), language),
		related: await cards(related.slice(0, 4), language),
		reviews,
		rating: reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0
	};
}

/** Search suggestions: a few products, collections and journal stories. */
export async function suggest(q, language = 'en') {
	q = String(q || '').trim().slice(0, 80);
	if (q.length < 2) return null;
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const [found, cats, posts] = await Promise.all([
		list({ q }, new URLSearchParams(), 6, language),
		sql`select slug, title, translations from categories c where ${visibleCategory()} and (title ilike ${like} or translations #>> '{ar,title}' ilike ${like}) and exists (
				select 1 from product_categories pc join products p on p.id = pc.product_id where pc.category_id = c.id and p.status = 'active' and ${visibleProduct()}) order by sort limit 4`,
		sql`select slug, title, translations from posts p where status = 'published' and published_at <= now() and ${visiblePost()}
			and (title ilike ${like} or excerpt ilike ${like} or translations #>> '{ar,title}' ilike ${like} or translations #>> '{ar,excerpt}' ilike ${like})
			order by published_at desc limit 4`
	]);
	return {
		q,
		products: found.products,
		total: found.total,
		cats: cats.map((row) => localizedRecord(row, language, ['title'])),
		posts: posts.map((row) => localizedRecord(row, language, ['title']))
	};
}
