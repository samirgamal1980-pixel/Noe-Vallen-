import { fail } from '@sveltejs/kit';
import { wantStock } from '$lib/server/forms.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { isEmail } from '$lib/util.js';

export const load = () => ({ seo: { title: 'Back in stock', noindex: true } });
export const actions = {
	default: async (ev) => {
		const f = await ev.request.formData();
		if (f.get('website')) return { done: true };
		const email = String(f.get('email') || '').trim();
		const variant = String(f.get('variant') || '');
		if (!isEmail(email)) return fail(422, { message: 'Enter an email address, for example name@example.com.' });
		if (!/^[0-9a-f-]{36}$/.test(variant)) return fail(422, { message: 'Choose a size first.' });
		if (!allow(ev, 'notify', 10, 60)) return fail(429, { message: TOO_MANY });
		if ((await wantStock(email, variant)) === 'gone') return fail(404, { message: 'This piece is no longer available.' });
		return { done: true };
	}
};
