import { fail, redirect } from '@sveltejs/kit';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { recordReminderBag } from '$lib/server/checkout-reminders.js';

const safe = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/account');
export async function load({ locals, url }) {
	if (await locals.user()) redirect(303, safe(url.searchParams.get('next')));
	return { next: safe(url.searchParams.get('next')), seo: { title: 'Sign in', noindex: true } };
}
export const actions = {
	default: async (ev) => {
		const { request, locals, url } = ev;
		const f = await request.formData();
		const email = String(f.get('email') || '').trim();
		if (!allow(ev, 'login', 10, 15)) return fail(429, { email, message: TOO_MANY });
		const { data, error } = await locals.supabase.auth.signInWithPassword({ email, password: String(f.get('password') || '') });
		if (error) {
			const msg = error.code === 'email_not_confirmed' ? 'Confirm your email address first: open the link we sent you when you signed up.' : 'The email address or password is not right.';
			return fail(400, { email, message: msg });
		}
		try {
			await recordReminderBag(data.user, ev.cookies, url);
		} catch (error) {
			console.error('[checkout reminder sign-in]', error);
		}
		redirect(303, safe(f.get('next') || url.searchParams.get('next')));
	}
};
