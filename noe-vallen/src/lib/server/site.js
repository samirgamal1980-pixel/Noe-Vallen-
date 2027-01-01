// What every page needs: menus, the public part of the settings, whether demo content is in.
import { sql } from './db.js';
import { settings } from './settings.js';
import { categoryCounts } from './catalog.js';
import { demoPreview, previewMenus, previewStories } from './demo-preview.js';
import { hiddenPaths, visibilityEnabled, visibilityPath } from './storefront-visibility.js';

let cache = null;
let at = 0;
export const forgetSite = () => (cache = null);

const prune = (items, counts, hidden) =>
	(items || [])
		.filter((n) => n.enabled !== false)
		.map((n) => ({ title: n.title, arTitle: n.arTitle || '', url: n.url || '', items: prune(n.items, counts, hidden) }))
		.filter((n) => {
			if (hidden.has(visibilityPath(n.url))) return false;
			const m = /^\/collections\/([a-z0-9-]+)$/.exec(n.url);
			// a link to an empty collection is hidden, unless it heads a group with links under it
			return !m || n.items.length || (counts.get(m[1]) || 0) > 0;
		});
const menuPaths = (items) => (items || []).flatMap((item) => [item.url, ...menuPaths(item.items)]);

function localizeMenu(items, language) {
	return (items || []).map(({ arTitle, items: children, ...item }) => ({
		...item,
		title: language === 'ar' ? arTitle?.trim() || item.title : item.title,
		items: localizeMenu(children, language)
	}));
}

function localize(site, language) {
	const { translations, hidden, ...publicSite } = site;
	const ar = translations?.ar || {};
	const stories = site.stories.map(({ translations: storyTranslations, ...story }, index) => {
		const translated = ar.stories?.[index] || storyTranslations?.ar || {};
		return language === 'ar' ? {
			...story,
			title: translated.title || story.title,
			text: translated.text || story.text,
			cta: translated.cta || story.cta
		} : story;
	}).filter((story) => !hidden.has(visibilityPath(story.link)));
	const menus = Object.fromEntries(Object.entries(site.menus).map(([key, menu]) => {
		const { arName, ...publicMenu } = menu;
		return [key, {
			...publicMenu,
			name: language === 'ar' ? arName?.trim() || menu.name : menu.name,
			items: localizeMenu(menu.items, language)
		}];
	}));
	const safeSite = { ...publicSite, stories, menus };
	if (language !== 'ar') return safeSite;
	return {
		...safeSite,
		seo_description: ar.seo_description || site.seo_description,
		announce: site.announce ? { ...site.announce, text: ar.announce_text || site.announce.text } : null,
		delivery_note: ar.delivery_note || site.delivery_note,
		sizes: {
			women: ar.sizes_women || site.sizes.women,
			men: ar.sizes_men || site.sizes.men,
			note: ar.sizes_note || site.sizes.note
		},
		cookie: site.cookie ? ar.cookie_text || site.cookie : '',
		demo: site.demo ? ar.demo_notice || site.demo : '',
	};
}

export async function site(language = 'en') {
	if (!visibilityEnabled() && cache && Date.now() - at < 15000) return localize(cache, language);
	const [s, rows, counts, [demo]] = await Promise.all([
		settings(),
		sql`select key, name, ar_name, items from menus`,
		categoryCounts(),
		sql`select exists (select 1 from products where is_demo) or exists (select 1 from pages where is_demo) as on`
	]);
	const preview = demoPreview();
	const t = s.site;
	const hidden = preview ? new Set() : await hiddenPaths([
		...rows.flatMap((row) => menuPaths(row.items)), t.announce_link, ...t.stories.map((story) => story.link)
	]);
	const menus = preview ? previewMenus(language) : {};
	if (!preview) for (const r of rows) menus[r.key] = { name: r.name, arName: r.ar_name, items: s.menu_visibility[r.key] === false ? [] : prune(r.items, counts, hidden) };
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
		announce: t.announce_show && t.announce_text ? { text: t.announce_text, link: hidden.has(visibilityPath(t.announce_link)) ? '' : t.announce_link } : null,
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
		menus,
		hidden,
		translations: t.translations
	};
	at = Date.now();
	return localize(cache, language);
}
