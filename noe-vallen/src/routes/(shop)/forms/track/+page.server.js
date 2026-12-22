import { fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';

export const load = () => ({ seo: { title: 'Track your order', noindex: true } });
export const actions = {
	default: async (ev) => {
		const f = await ev.request.formData();
		const n = parseInt(String(f.get('order') || '').replace(/\D/g, ''), 10);
		const email = String(f.get('email') || '').trim().toLowerCase();
		if (!allow(ev, 'track', 10, 30)) return fail(429, { message: TOO_MANY });
		const [o] = n > 0 && email ? await sql`select number, access_key from orders where number = ${n} and lower(email) = ${email}` : [];
		if (!o) return fail(404, { message: 'We could not find an order with that number and email address. Check both and try again.' });
		redirect(303, `/order/${o.number}?key=${o.access_key}`);
	}
};
