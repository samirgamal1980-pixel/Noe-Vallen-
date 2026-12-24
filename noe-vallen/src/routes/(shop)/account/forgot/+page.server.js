import { fail } from '@sveltejs/kit';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { abs } from '$lib/server/mail.js';
import { isEmail } from '$lib/util.js';

export const load = () => ({ seo: { title: 'Reset your password', noindex: true } });
export const actions = {
	default: async (ev) => {
		const f = await ev.request.formData();
		const email = String(f.get('email') || '').trim();
		if (!isEmail(email)) return fail(422, { email, message: 'Enter an email address, for example name@example.com.' });
		if (!allow(ev, 'forgot', 5, 60)) return fail(429, { email, message: TOO_MANY });
		const { error } = await ev.locals.supabase.auth.resetPasswordForEmail(email, { redirectTo: abs('/auth/confirm?next=/account/reset') });
		if (error) console.error('[auth] Supabase password reset email failed:', error.code, error.message);
		return { sent: email }; // the same answer whether or not the address has an account
	}
};
