import { sql } from '$lib/server/db.js';
import { abs } from '$lib/server/mail.js';

const SKIP = new Set(['home', 'bespoke-received', 'wishlist', 'cookie-settings', 'track-your-order']);
export async function GET() {
	const [pages, cats, products, posts] = await Promise.all([
		sql`select slug, updated_at from pages where status = 'published'`,
		sql`select c.slug from categories c where exists (select 1 from product_categories pc join products p on p.id = pc.product_id where pc.category_id = c.id and p.status = 'active')`,
		sql`select slug, updated_at from products where status = 'active'`,
		sql`select slug, published_at from posts where status = 'published' and published_at <= now()`
	]);
	const urls = [
		['/', null],
		...pages.filter((p) => !SKIP.has(p.slug)).map((p) => [`/${p.slug}`, p.updated_at]),
		...cats.map((c) => [`/collections/${c.slug}`, null]),
		...products.map((p) => [`/products/${p.slug}`, p.updated_at]),
		['/journal', null],
		...posts.map((p) => [`/journal/${p.slug}`, p.published_at])
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
		.map(([u, d]) => `<url><loc>${abs(u)}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`)
		.join('\n')}\n</urlset>`;
	return new Response(xml, { headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=3600' } });
}
