import { fail } from '@sveltejs/kit';
import { changeBag, BagError } from '$lib/server/bag.js';

export const load = () => ({ seo: { title: 'Shopping bag', noindex: true } });

// For browsers without JavaScript: the same changes as /api/bag, as plain form posts.
export const actions = {
	add: async ({ request, cookies }) => {
		const f = await request.formData();
		try {
			await changeBag(cookies, String(f.get('id') || ''), Math.max(1, parseInt(f.get('qty'), 10) || 1), 'add');
		} catch (e) {
			if (e instanceof BagError) return fail(422, { message: e.message });
			throw e;
		}
	},
	set: async ({ request, cookies }) => {
		const f = await request.formData();
		try {
			await changeBag(cookies, String(f.get('id') || ''), Math.max(0, parseInt(f.get('qty'), 10) || 0), 'set');
		} catch (e) {
			if (e instanceof BagError) return fail(422, { message: e.message });
			throw e;
		}
	}
};
