import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { importStep, removeDemo, demoAvailable } from '$lib/server/demo.js';

export async function load() {
	const [r] = await sql`select value from settings where key = 'demo'`;
	const [[c]] = await Promise.all([sql`select (select count(*)::int from products where is_demo) as products, (select count(*)::int from media where is_demo) as media, (select count(*)::int from pages where is_demo) as pages`]);
	return { imported: r?.value?.imported_at || null, counts: c, available: demoAvailable() };
}
export const actions = {
	step: async ({ request }) => {
		const f = await request.formData();
		try {
			return await importStep(String(f.get('step') || 'start'));
		} catch (e) {
			console.error('[demo]', e);
			return fail(500, { message: e.message });
		}
	},
	remove: async ({ request }) => {
		const f = await request.formData();
		const n = await removeDemo({ withPages: f.get('pages') === 'yes' });
		return { removed: n };
	}
};
