import fs from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';

let demo;
function readDemo() {
	demo ||= JSON.parse(fs.readFileSync(path.join(process.cwd(), 'demo', 'demo.json'), 'utf8'));
	return demo;
}

export const demoPreview = () => !env.DATABASE_URL;

export const previewMedia = (file, alt = '') => file ? {
	id: file,
	path: file,
	width: 1600,
	height: 2000,
	widths: [540, 960, 1600],
	alt
} : null;

function replaceImages(value) {
	if (Array.isArray(value)) return value.map(replaceImages);
	if (!value || typeof value !== 'object') return value;
	if (value.$image) return previewMedia(value.$image);
	return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceImages(item)]));
}

const colours = () => Object.fromEntries(readDemo().colours.map((c) => [c.name.toLowerCase(), c]));

export function previewCard(product) {
	const names = [...new Set(product.variants.map((v) => v.colour).filter(Boolean))];
	const def = names[0] || '';
	const firstFile = product.images.find((i) => i.colour === def)?.file || product.images[0]?.file;
	const secondFile = product.images.find((i) => i.file !== firstFile)?.file;
	const prices = product.variants.map((v) => v.price ?? product.price);
	const min = prices.length ? Math.min(...prices) : product.price;
	const max = prices.length ? Math.max(...prices) : product.price;
	const map = colours();
	return {
		id: product.slug,
		slug: product.slug,
		url: `/products/${product.slug}`,
		title: product.title,
		price: min,
		from: max > min,
		compare_at: null,
		in_stock: product.variants.some((v) => v.stock > 0),
		quick: true,
		image: previewMedia(firstFile, product.title),
		image2: previewMedia(secondFile, product.title),
		colours: names.map((name) => ({
			name,
			slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
			hex: map[name.toLowerCase()]?.hex || '#B9AF9F',
			image: previewMedia(product.images.find((i) => i.colour === name)?.file || firstFile, product.title),
			url: `/products/${product.slug}?colour=${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
		})),
		groups: names.map((colour) => ({
			colour,
			slug: colour.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
			items: product.variants.filter((v) => v.colour === colour).map((v) => ({
				id: `${product.slug}:${v.colour}:${v.size}`,
				label: v.size || v.colour,
				ok: v.stock > 0
			}))
		}))
	};
}

export function previewPage(slug) {
	const d = readDemo();
	const page = d.pages.find((p) => p.slug === slug);
	if (!page) return null;
	const sections = page.sections.map((section) => {
		const s = replaceImages(section);
		if (s.type === 'product-rail') {
			const category = s.settings.collection;
			const limit = s.settings.limit || 8;
			const products = d.products.filter((p) => p.categories.includes(category)).slice(0, limit);
			s.data = {
				cat: { url: `/collections/${category}`, title: s.settings.heading },
				cards: products.map(previewCard)
			};
		}
		if (s.type === 'signature-pieces') {
			const category = s.settings.collection;
			const limit = s.settings.limit || 8;
			const products = d.products.filter((p) => p.categories.includes(category)).slice(0, limit);
			s.data = {
				cat: { url: `/collections/${category}`, title: s.settings.heading },
				cards: products.map(previewCard)
			};
		}
		if (s.type === 'collection-stories') {
			s.items = s.items.map((item) => ({
				...item,
				cat: {
					url: `/collections/${item.collection}`,
					title: item.title,
					image: item.image
				}
			}));
		}
		if (s.type === 'journal-feature') s.data = { posts: [] };
		return s;
	});
	return {
		page: { title: page.title, template: page.template, body: page.body || '', is_demo: true, status: 'published' },
		sections,
		h1: sections[0]?.type !== 'hero',
		overlay: null,
		seo: { title: page.seo_title || page.title, description: page.seo_description || '' }
	};
}

export function previewCategory(slug) {
	const d = readDemo();
	const category = d.categories.find((c) => c.slug === slug);
	if (!category) return null;
	const products = d.products.filter((p) => p.categories.includes(slug));
	const cards = products.map(previewCard);
	return {
		category,
		list: {
			products: cards,
			total: cards.length,
			page: 1,
			pages: 1,
			sort: 'featured',
			facets: [],
			active: 0,
			price: { min: null, max: null, top: Math.max(...cards.map((c) => c.price), 0) / 100 },
			all: cards.length
	}
	};
}

export function previewProduct(slug) {
	const d = readDemo();
	const p = d.products.find((p) => p.slug === slug);
	if (!p) return null;
	const map = colours();
	const names = [...new Set(p.variants.map((v) => v.colour).filter(Boolean))];
	const variants = p.variants.map((v) => ({
		id: `${p.slug}:${v.colour}:${v.size}`,
		colour: v.colour,
		size: v.size,
		sku: v.sku,
		price: p.price,
		stock: v.stock
	}));
	const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
	const images = p.images.map((i) => ({ ...previewMedia(i.file, i.alt), colour: i.colour || '' }));
	const department = p.categories.includes('men') ? 'men' : 'women';
	const trail = [
		[department === 'men' ? 'Men' : 'Women', `/${department}`],
		[p.categories.includes('women-dresses') ? 'Dresses' : p.primary, p.categories.includes('women-dresses') ? '/collections/women-dresses' : `/collections/${p.primary}`],
		[p.title]
	];
	return {
		product: {
			id: p.slug,
			slug: p.slug,
			title: p.title,
			price: p.price,
			compare_at: null,
			summary: p.summary,
			description: p.description,
			details: p.details,
			fit_note: p.fit_note,
			care: p.care,
			attributes: p.attributes,
			status: 'active',
			is_demo: true
		},
		variants,
		images,
		colours: names.map((name) => ({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), hex: map[name.toLowerCase()]?.hex || '#B9AF9F' })),
		sizes,
		dept: department,
		trail,
		look: [],
		related: d.products.filter((x) => x.slug !== p.slug).slice(0, 4).map(previewCard),
		reviews: [],
		rating: 0
	};
}
