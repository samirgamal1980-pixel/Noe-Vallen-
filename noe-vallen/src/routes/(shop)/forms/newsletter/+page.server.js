import { fail } from '@sveltejs/kit';
import { subscribe } from '$lib/server/forms.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { isEmail } from '$lib/util.js';

export const load = () => ({ seo: { title: 'Newsletter', noindex: true } });
export const actions = {
	default: async (ev) => {
		const f = await ev.request.formData();
		if (f.get('website')) return { done: true };
		const email = String(f.get('email') || '').trim();
		if (!isEmail(email)) return fail(422, { message: 'Enter an email address, for example name@example.com.' });
		if (!allow(ev, 'letters', 8, 60)) return fail(429, { message: TOO_MANY });
		await subscribe(email, String(f.get('source') || 'website').slice(0, 60));
		return { done: true };
	}
};
