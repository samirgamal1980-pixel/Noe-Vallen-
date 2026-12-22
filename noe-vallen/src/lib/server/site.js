// What every page needs: menus, the public part of the settings, whether demo content is in.
import { sql } from './db.js';
import { settings } from './settings.js';
import { categoryCounts } from './catalog.js';
import { demoPreview, previewMenus, previewStories } from './demo-preview.js';

let cache = null;
let at = 0;
export const forgetSite = () => (cache = null);

const prune = (items, counts) =>
	(items || [])
		.map((n) => ({ title: n.title, url: n.url || '', items: prune(n.items, counts) }))
		.filter((n) => {
			const m = /^\/collections\/([a-z0-9-]+)$/.exec(n.url);
			// a link to an empty collection is hidden, unless it heads a group with links under it
			return !m || n.items.length || (counts.get(m[1]) || 0) > 0;
		});

export async function site() {
	if (cache && Date.now() - at < 15000) return cache;
	const [s, rows, counts, [demo]] = await Promise.all([
		settings(),
		sql`select key, name, items from menus`,
		categoryCounts(),
		sql`select exists (select 1 from products where is_demo) or exists (select 1 from pages where is_demo) as on`
	]);
	const preview = demoPreview();
	const menus = preview ? previewMenus() : {};
	if (!preview) for (const r of rows) menus[r.key] = { name: r.name, items: prune(r.items, counts) };
	const t = s.site;
	cache = {
		wordmark: t.wordmark,
		seo_description: t.seo_description,
		logo: t.logo,
		social: [
			['Instagram', t.instagram],
			['Pinterest', t.pinterest],
			['TikTok', t.tiktok]
		].filter((x) => x[1]),
		colours: t.colours,
		announce: t.announce_show && t.announce_text ? { text: t.announce_text, link: t.announce_link } : null,
		quick_add: t.quick_add,
		delivery_note: t.delivery_note,
		low_stock: t.low_stock,
		sizes: { women: t.sizes_women, men: t.sizes_men, note: t.sizes_note },
		cookie: t.cookie_banner ? t.cookie_text : '',
		demo: t.show_demo && demo.on ? t.demo_notice : '',
		demo_on: t.show_demo,
		stories: preview ? previewStories(t.stories) : t.stories,
		currency: t.currency,
		locale: t.locale,
		menus
	};
	at = Date.now();
	return cache;
}
