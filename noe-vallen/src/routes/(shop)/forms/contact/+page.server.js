import { fail } from '@sveltejs/kit';
import { contact } from '$lib/server/forms.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { isEmail } from '$lib/util.js';

const s = (f, k, n) => String(f.get(k) || '').trim().slice(0, n);
export const load = () => ({ seo: { title: 'Contact', noindex: true } });
export const actions = {
	default: async (ev) => {
		const f = await ev.request.formData();
		if (f.get('website')) return { done: true };
		const m = { name: s(f, 'name', 120), email: s(f, 'email', 200), topic: s(f, 'topic', 120), order: s(f, 'order', 40), message: s(f, 'message', 5000) };
		if (!m.name || !isEmail(m.email) || !m.message) return fail(422, { message: 'Enter your name, your email address and a message.' });
		if (!allow(ev, 'contact', 5, 60)) return fail(429, { message: TOO_MANY });
		const r = await contact(m);
		if (r === 'failed') return fail(502, { message: 'Your message is saved, but the email to our team did not go out. We will still read it.' });
		return { done: true };
	}
};
