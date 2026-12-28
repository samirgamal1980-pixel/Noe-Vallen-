import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings, saveSettings, STATUSES } from '$lib/server/settings.js';
import { refresh } from '$lib/server/admin.js';
import { slugify, isEmail } from '$lib/util.js';
import { CODES } from '$lib/countries.js';

export async function load() {
	const s = await settings();
	return { s, colours: await sql`select slug, name, hex, sort from colours order by sort, name`, statuses: STATUSES.slice(1) };
}

const hex = (v) => (/^#[0-9a-f]{6}$/i.test(String(v || '').trim()) ? String(v).trim() : null);
const json = (f, k) => {
	try {
		return JSON.parse(String(f.get(k) || 'null'));
	} catch {
		return null;
	}
};
const t = (f, k, n = 400) => String(f.get(k) ?? '').trim().slice(0, n);

export const actions = {
	site: async ({ request }) => {
		const f = await request.formData();
		const cur = (await settings()).site;
		const colours = {};
		for (const k of Object.keys(cur.colours)) colours[k] = hex(f.get('c_' + k)) || cur.colours[k];
		const stories = (json(f, 'stories') || []).slice(0, 3).map((x) => ({
			item: String(x.item || '').slice(0, 60), title: String(x.title || '').slice(0, 120), text: String(x.text || '').slice(0, 300), cta: String(x.cta || '').slice(0, 60),
			translations: { ar: { title: String(x.translations?.ar?.title || '').slice(0, 120), text: String(x.translations?.ar?.text || '').slice(0, 300), cta: String(x.translations?.ar?.cta || '').slice(0, 60) } },
			link: String(x.link || '').slice(0, 300), image: x.image?.path ? x.image : null
		}));
		const filters = String(f.get('filters') || '').split('\n').map((l) => l.split(':').map((x) => x.trim())).filter((x) => x[0]).map(([label, key]) => ({ key: slugify(key || label), label })).slice(0, 12);
		const arabicFilters = t(f, 'ar_filters', 3000).split('\n').map((label) => label.trim());
		const currentArabic = cur.translations?.ar || {};
		const email = t(f, 'store_email', 200);
		if (email && !isEmail(email)) return fail(422, { message: 'The shop email address does not look right.' });
		await saveSettings('site', {
			...cur,
			wordmark: t(f, 'wordmark', 60) || 'NOE VALLEN',
			seo_description: t(f, 'seo_description'),
			logo: json(f, 'logo')?.path ? json(f, 'logo') : null,
			instagram: t(f, 'instagram', 300), pinterest: t(f, 'pinterest', 300), tiktok: t(f, 'tiktok', 300),
			colours,
			announce_show: f.get('announce_show') === 'on', announce_text: t(f, 'announce_text', 200), announce_link: t(f, 'announce_link', 300),
			quick_add: f.get('quick_add') === 'on', delivery_note: t(f, 'delivery_note', 300), low_stock: Math.max(0, parseInt(f.get('low_stock'), 10) || 0),
			filters,
			sizes_women: t(f, 'sizes_women', 4000), sizes_men: t(f, 'sizes_men', 4000), sizes_note: t(f, 'sizes_note', 300),
			cookie_banner: f.get('cookie_banner') === 'on', cookie_text: t(f, 'cookie_text', 600),
			show_demo: f.get('show_demo') === 'on', demo_notice: t(f, 'demo_notice', 300),
			stories,
			translations: { ar: {
				...currentArabic,
				seo_description: t(f, 'ar_seo_description', 400),
				announce_text: t(f, 'ar_announce_text', 200),
				delivery_note: t(f, 'ar_delivery_note', 300),
				filters: Object.fromEntries(filters.map((filter, i) => [filter.key, arabicFilters[i] || ''])),
				sizes_women: t(f, 'ar_sizes_women', 4000),
				sizes_men: t(f, 'ar_sizes_men', 4000),
				sizes_note: t(f, 'ar_sizes_note', 300),
				cookie_text: t(f, 'ar_cookie_text', 600),
				demo_notice: t(f, 'ar_demo_notice', 300)
			} },
			store: { name: t(f, 'store_name', 120), email, phone: t(f, 'store_phone', 60), address: t(f, 'store_address', 300) },
			currency: cur.currency, locale: t(f, 'locale', 20) || 'en-IE'
		});
		refresh();
		return { saved: 'site' };
	},
	shipping: async ({ request }) => {
		const f = await request.formData();
		const countries = t(f, 'countries', 2000).toUpperCase().split(/[\s,]+/).filter((c) => CODES.includes(c));
		if (!countries.length) return fail(422, { message: 'List at least one country code, such as NL.' });
		const rates = (json(f, 'rates') || []).filter((r) => String(r.name || '').trim()).slice(0, 12).map((r, i) => {
			const c = (v) => (v === '' || v == null ? null : Math.round(parseFloat(String(v).replace(',', '.')) * 100));
			return {
				id: slugify(r.id || r.name) || 'rate-' + i,
				name: String(r.name).trim().slice(0, 80),
				note: String(r.note || '').slice(0, 120),
				translations: { ar: { name: String(r.arName || '').trim().slice(0, 80), note: String(r.arNote || '').trim().slice(0, 120) } },
				price: Math.max(0, c(r.price) || 0), free_over: c(r.free_over),
				countries: String(r.countries || '').toUpperCase().split(/[\s,]+/).filter((x) => CODES.includes(x))
			};
		});
		if (!rates.length) return fail(422, { message: 'Add at least one delivery method.' });
		await saveSettings('shipping', { countries: [...new Set(countries)], rates });
		refresh();
		return { saved: 'shipping' };
	},
	bespoke: async ({ request }) => {
		const f = await request.formData();
		const team = t(f, 'teamEmail', 200), contact = t(f, 'contactEmail', 200);
		if ((team && !isEmail(team)) || (contact && !isEmail(contact))) return fail(422, { message: 'Check the email addresses.' });
		const notify = {};
		for (const s of (await load()).statuses) notify[s] = f.get('n_' + s) === 'on';
		await saveSettings('bespoke', { retentionMonths: Math.min(120, Math.max(1, parseInt(f.get('retentionMonths'), 10) || 24)), deposit: Math.min(100, Math.max(1, parseInt(f.get('deposit'), 10) || 50)), teamEmail: team, contactEmail: contact, notify });
		refresh();
		return { saved: 'bespoke' };
	},
	colours: async ({ request }) => {
		const rows = (json(await request.formData(), 'rows') || []).filter((r) => String(r.name || '').trim() && hex(r.hex));
		await sql.begin(async (tx) => {
			await tx`delete from colours`;
			for (const [i, r] of rows.entries()) await tx`insert into colours (slug, name, hex, sort) values (${slugify(r.name)}, ${String(r.name).trim().slice(0, 60)}, ${hex(r.hex)}, ${i}) on conflict do nothing`;
		});
		refresh();
		return { saved: 'colours' };
	}
};
