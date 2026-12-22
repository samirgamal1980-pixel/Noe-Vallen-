import { fail, redirect } from '@sveltejs/kit';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { abs } from '$lib/server/mail.js';
import { isEmail } from '$lib/util.js';

export async function load({ locals }) {
	if (await locals.user()) redirect(303, '/account');
	return { seo: { title: 'Create an account', noindex: true } };
}
export const actions = {
	default: async (ev) => {
		const { request, locals } = ev;
		const f = await request.formData();
		const name = String(f.get('name') || '').trim().slice(0, 120);
		const email = String(f.get('email') || '').trim();
		const password = String(f.get('password') || '');
		const keep = { name, email };
		if (!name) return fail(422, { ...keep, message: 'Enter your name.' });
		if (!isEmail(email)) return fail(422, { ...keep, message: 'Enter an email address, for example name@example.com.' });
		if (password.length < 8) return fail(422, { ...keep, message: 'Choose a password of at least 8 characters.' });
		if (!allow(ev, 'register', 5, 60)) return fail(429, { ...keep, message: TOO_MANY });
		const { data, error } = await locals.supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: abs('/auth/confirm?next=/account') } });
		if (error) {
			const msg = error.code === 'weak_password' ? 'Choose a stronger password: longer, or with letters and numbers.' : error.code === 'user_already_exists' ? 'There is already an account with this email address. Sign in, or reset your password.' : 'The account could not be created. Try again in a moment.';
			return fail(400, { ...keep, message: msg });
		}
		if (data.session) redirect(303, '/account');
		return { sent: email };
	}
};
