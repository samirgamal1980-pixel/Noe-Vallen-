import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { refresh } from '$lib/server/admin.js';
import { settings } from '$lib/server/settings.js';
import { visibilityEnabled } from '$lib/server/storefront-visibility.js';

const KEYS = { primary: 'Main menu', care: 'Customer Care', brand: 'The Brand', legal: 'Legal', suggestions: 'Search suggestions' };
const localize = (items) => (items || []).map((item) => ({
	...item,
	arTitle: item.arTitle || '',
	items: localize(item.items)
}));
export async function load() {
	const [rows, s] = await Promise.all([sql`select key, name, ar_name, items from menus`, settings()]);
	return { visibilityEnabled: visibilityEnabled(), menus: Object.entries(KEYS).map(([key, name]) => {
		const row = rows.find((item) => item.key === key);
		return row ? { ...row, enabled: s.menu_visibility[key] !== false, ar_name: row.ar_name || '', items: localize(row.items) } : { key, name, ar_name: '', enabled: s.menu_visibility[key] !== false, items: [] };
	}) };
}
const clean = (items, d = 1) => (Array.isArray(items) ? items : []).filter((i) => String(i.title || '').trim()).slice(0, 60).map((i) => ({
	title: String(i.title).trim().slice(0, 80),
	arTitle: String(i.arTitle || '').trim().slice(0, 80),
	url: String(i.url || '').trim().slice(0, 300),
	enabled: i.enabled !== false,
	items: d < 3 ? clean(i.items, d + 1) : []
}));
export const actions = {
	save: async ({ request }) => {
		const f = await request.formData();
		const key = String(f.get('key'));
		if (!Object.hasOwn(KEYS, key)) return fail(422, { message: 'Unknown menu.' });
		let items;
		try {
			items = clean(JSON.parse(String(f.get('items') || '[]')));
		} catch {
			return fail(422, { message: 'The menu could not be read.' });
		}
		const name = String(f.get('name') || KEYS[key]).trim().slice(0, 60);
		const arName = String(f.get('ar_name') || '').trim().slice(0, 60);
		await sql.begin(async (tx) => {
			await tx`insert into menus (key, name, ar_name, items, updated_at) values (${key}, ${name}, ${arName}, ${tx.json(items)}, now()) on conflict (key) do update set name = excluded.name, ar_name = excluded.ar_name, items = excluded.items, updated_at = now()`;
			if (f.has('visibility_present')) {
				await tx`insert into settings (key, value, updated_at) values ('menu_visibility', ${tx.json({ [key]: f.get('enabled') === 'yes' })}, now())
					on conflict (key) do update set value = settings.value || excluded.value, updated_at = now()`;
			}
		});
		refresh();
		return { saved: key };
	}
};
