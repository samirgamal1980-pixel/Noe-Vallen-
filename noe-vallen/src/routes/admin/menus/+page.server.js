import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { refresh } from '$lib/server/admin.js';

const KEYS = { primary: 'Main menu', care: 'Customer Care', brand: 'The Brand', legal: 'Legal', suggestions: 'Search suggestions' };
const localize = (items) => (items || []).map((item) => ({
	...item,
	arTitle: item.arTitle || '',
	items: localize(item.items)
}));
export async function load() {
	const rows = await sql`select key, name, ar_name, items from menus`;
	return { menus: Object.entries(KEYS).map(([key, name]) => {
		const row = rows.find((item) => item.key === key);
		return row ? { ...row, ar_name: row.ar_name || '', items: localize(row.items) } : { key, name, ar_name: '', items: [] };
	}) };
}
const clean = (items, d = 1) => (Array.isArray(items) ? items : []).filter((i) => String(i.title || '').trim()).slice(0, 60).map((i) => ({
	title: String(i.title).trim().slice(0, 80),
	arTitle: String(i.arTitle || '').trim().slice(0, 80),
	url: String(i.url || '').trim().slice(0, 300),
	items: d < 3 ? clean(i.items, d + 1) : []
}));
export const actions = {
	save: async ({ request }) => {
		const f = await request.formData();
		const key = String(f.get('key'));
		if (!KEYS[key]) return fail(422, { message: 'Unknown menu.' });
		let items;
		try {
			items = clean(JSON.parse(String(f.get('items') || '[]')));
		} catch {
			return fail(422, { message: 'The menu could not be read.' });
		}
		const name = String(f.get('name') || KEYS[key]).trim().slice(0, 60);
		const arName = String(f.get('ar_name') || '').trim().slice(0, 60);
		await sql`insert into menus (key, name, ar_name, items, updated_at) values (${key}, ${name}, ${arName}, ${sql.json(items)}, now()) on conflict (key) do update set name = excluded.name, ar_name = excluded.ar_name, items = excluded.items, updated_at = now()`;
		refresh();
		return { saved: key };
	}
};
