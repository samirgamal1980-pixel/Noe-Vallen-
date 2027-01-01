// Fill page sections with what they show: products, collections, journal stories.
import { sql } from './db.js';
import { cards, category, categoryProductIds, categoryCounts } from './catalog.js';
import { withDefaults, itemDefaults, SECTIONS } from '$lib/sections/schema.js';
import { localizedRecord } from '$lib/localization.js';
import { hiddenPaths, visibilityPath, visiblePost } from './storefront-visibility.js';
import { sectionPaths, filterSectionLinks } from '$lib/section-visibility.js';

const MEDIA = () => sql`m.id, m.path, m.width, m.height, m.widths, m.alt`;

async function catInfo(slug, language) {
	if (!slug) return null;
	const c = await category(slug, language);
	return c ? { slug: c.slug, title: c.title, url: `/collections/${c.slug}`, image: c.image } : null;
}

export async function postsList(limit, exclude = null, language = 'en') {
	return sql`select p.slug, p.title, p.excerpt, p.published_at, ${MEDIA()}
			, p.translations
		from posts p left join media m on m.id = p.cover_id
		where p.status = 'published' and p.published_at <= now() and ${visiblePost()} and (${exclude}::uuid is null or p.id <> ${exclude})
		order by p.published_at desc limit ${limit}`.then((rows) =>
		rows.map((row) => {
			const r = localizedRecord(row, language, ['title', 'excerpt']);
			return { slug: r.slug, title: r.title, excerpt: r.excerpt, date: r.published_at, cover: r.path ? { id: r.id, path: r.path, width: r.width, height: r.height, widths: r.widths, alt: r.alt } : null };
		})
	);
}

/** sections: [{ type, settings, items }]. Returns them with defaults and data, ready to render. */
export async function prepare(sections, { postId = null, language = 'en' } = {}) {
	let h1 = false;
	const out = [];
	const hidden = await hiddenPaths((sections || []).filter((s) => s && s.enabled !== false).flatMap(sectionPaths));
	for (const raw of sections || []) {
		if (!SECTIONS[raw.type] || raw.enabled === false) continue;
		const s = { id: raw.id, type: raw.type, settings: withDefaults(raw.type, raw.settings), items: (raw.items || []).map((i) => itemDefaults(raw.type, i)), data: {} };
		const t = s.type;
		if (t === 'product-rail' || t === 'signature-pieces') {
			s.data.cat = await catInfo(s.settings.collection, language);
			s.data.cards = s.data.cat ? await cards(await categoryProductIds(s.settings.collection, Number(s.settings.limit) || 8), language) : [];
			if (!s.data.cards.length) continue;
		}
		if (t === 'collection-stories') {
			for (const i of s.items) i.cat = await catInfo(i.collection, language);
		}
		if (t === 'category-index') {
			const counts = await categoryCounts();
			const rows = [];
			for (const i of s.items) {
				const c = await catInfo(i.collection, language);
				if (!c || !(counts.get(c.slug) > 0)) continue;
				let image = c.image;
				if (!image) {
					const [first] = await cards(await categoryProductIds(c.slug, 1), language);
					image = first?.image || null;
				}
				rows.push({ title: i.title || c.title, url: c.url, count: counts.get(c.slug), image });
			}
			if (!rows.length) continue;
			s.data.rows = rows;
		}
		if (t === 'journal-feature') {
			s.data.posts = await postsList(Number(s.settings.limit) || 5, postId, language);
			if (!s.data.posts.length) continue;
		}
		if (hidden.size) filterSectionLinks(s, (path) => hidden.has(visibilityPath(path)));
		if ((t === 'split-panels' || t === 'image-mosaic' || t === 'collection-stories' || t === 'faq') && !s.items.length) continue;
		// the page's one h1: the first hero, an introduction with a title, or the bespoke pages
		if (!h1 && ((t === 'hero' && (s.settings.overlay || !out.some((x) => x.type === 'hero'))) || (t === 'intro-text' && s.settings.heading) || t === 'bespoke-received' || t === 'bespoke-form')) {
			s.h1 = true;
			h1 = true;
		}
		out.push(s);
	}
	return { sections: out, h1, overlay: out[0]?.type === 'hero' && out[0].settings.overlay ? out[0].settings.tone || 'dark' : null };
}
