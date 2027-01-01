import { sql } from '$lib/server/db.js';
import { abs } from '$lib/server/mail.js';
import { isHiddenPath, visibilityEnabled, visibleCategory, visiblePage, visiblePost, visibleProduct } from '$lib/server/storefront-visibility.js';

const SKIP = new Set(['home', 'bespoke-received', 'wishlist', 'cookie-settings', 'track-your-order']);
export async function GET() {
	const [pages, cats, products, posts, journalHidden] = await Promise.all([
		sql`select slug, updated_at from pages p where status = 'published' and ${visiblePage()}`,
		sql`select c.slug from categories c where ${visibleCategory()} and exists (select 1 from product_categories pc join products p on p.id = pc.product_id where pc.category_id = c.id and p.status = 'active' and ${visibleProduct()})`,
		sql`select slug, updated_at from products p where status = 'active' and ${visibleProduct()}`,
		sql`select slug, published_at from posts p where status = 'published' and published_at <= now() and ${visiblePost()}`,
		isHiddenPath('/journal')
	]);
	const urls = [
		['/', null],
		...pages.filter((p) => !SKIP.has(p.slug)).map((p) => [`/${p.slug}`, p.updated_at]),
		...cats.map((c) => [`/collections/${c.slug}`, null]),
		...products.map((p) => [`/products/${p.slug}`, p.updated_at]),
		...(journalHidden ? [] : [['/journal', null]]),
		...posts.map((p) => [`/journal/${p.slug}`, p.published_at])
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
		.map(([u, d]) => `<url><loc>${abs(u)}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`)
		.join('\n')}\n</urlset>`;
	return new Response(xml, { headers: { 'content-type': 'application/xml', 'cache-control': visibilityEnabled() ? 'no-store' : 'public, max-age=3600' } });
}
