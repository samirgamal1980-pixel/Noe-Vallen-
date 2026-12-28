import { error, fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { product } from '$lib/server/catalog.js';
import { settings } from '$lib/server/settings.js';
import { abs } from '$lib/server/mail.js';
import { src } from '$lib/img.js';
import { demoPreview, previewProduct } from '$lib/server/demo-preview.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';
import { preferredLanguage } from '$lib/languages.js';

export async function load({ params, locals, url, cookies }) {
	const language = preferredLanguage(cookies.get('nv_language'));
	if (demoPreview()) {
		const d = previewProduct(params.slug, language);
		if (d) {
			return {
				...d,
				canReview: false,
				reviewed: false,
				signedIn: false,
				pick: url.searchParams.get('colour') || '',
				guideNote: 3,
				ld: {
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: d.product.title,
					description: d.product.description.replace(/<[^>]+>/g, '').trim(),
					offers: { '@type': 'Offer', priceCurrency: 'USD', price: (d.product.price / 100).toFixed(2), availability: 'https://schema.org/InStock' }
				},
				seo: { title: d.product.title, description: d.product.summary || '' }
			};
		}
	}
	const user = await locals.user();
	const staff = user && canAccessAdminPath(user.role, '/admin/products');
	const d = await product(params.slug, { preview: !!staff, language });
	if (!d) error(404, 'Product not found');
	const s = await settings();
	const p = d.product;
	// may this customer write a review? Only after buying the piece.
	let canReview = false;
	let reviewed = false;
	if (user) {
		const [b] = await sql`select 1 from order_items i join orders o on o.id = i.order_id
			where i.product_id = ${p.id} and o.user_id = ${user.id} and o.status in ('paid', 'shipped', 'completed') limit 1`;
		canReview = !!b;
		const [r] = await sql`select 1 from reviews where product_id = ${p.id} and user_id = ${user.id}`;
		reviewed = !!r;
	}
	const inStock = d.variants.some((v) => v.stock > 0);
	const prices = d.variants.map((v) => v.price);
	const ld = {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: p.title,
		description: p.description.replace(/<[^>]+>/g, '').trim(),
		image: d.images.slice(0, 4).map((m) => src(m, 1600)),
		sku: d.variants[0]?.sku || undefined,
		brand: { '@type': 'Brand', name: s.site.wordmark },
		offers: {
			'@type': 'AggregateOffer',
			priceCurrency: s.site.currency,
			lowPrice: ((prices.length ? Math.min(...prices) : p.price) / 100).toFixed(2),
			highPrice: ((prices.length ? Math.max(...prices) : p.price) / 100).toFixed(2),
			availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
			url: abs(`/products/${p.slug}`)
		}
	};
	if (d.reviews.length) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: d.rating.toFixed(1), reviewCount: d.reviews.length };
	return {
		...d,
		canReview: canReview && !reviewed,
		reviewed,
		signedIn: !!user,
		pick: url.searchParams.get('colour') || '',
		guideNote: s.site.low_stock,
		ld,
		seo: { title: p.seo_title || p.title, description: p.seo_description || p.description.replace(/<[^>]+>/g, '').slice(0, 160) }
	};
}

export const actions = {
	review: async ({ request, params, locals }) => {
		const user = await locals.user();
		if (!user) return fail(401, { review: 'Sign in to write a review.' });
		const f = await request.formData();
		const rating = parseInt(f.get('rating'), 10);
		const body = String(f.get('body') || '').trim().slice(0, 4000);
		const title = String(f.get('title') || '').trim().slice(0, 120);
		if (!(rating >= 1 && rating <= 5)) return fail(422, { review: 'Choose a rating from one to five.' });
		if (body.length < 10) return fail(422, { review: 'Write a few words about the piece.' });
		const [p] = await sql`select id from products where slug = ${params.slug}`;
		if (!p) return fail(404, { review: 'This piece no longer exists.' });
		const [o] = await sql`select o.id from order_items i join orders o on o.id = i.order_id
			where i.product_id = ${p.id} and o.user_id = ${user.id} and o.status in ('paid', 'shipped', 'completed') order by o.created_at desc limit 1`;
		if (!o) return fail(403, { review: 'Reviews come from customers who bought this piece.' });
		const name = (user.name || user.email.split('@')[0]).split(' ')[0];
		await sql`insert into reviews (product_id, user_id, order_id, rating, title, body, author_name) values (${p.id}, ${user.id}, ${o.id}, ${rating}, ${title || null}, ${body}, ${name})
			on conflict (product_id, user_id) do nothing`;
		return { reviewed: true };
	}
};
