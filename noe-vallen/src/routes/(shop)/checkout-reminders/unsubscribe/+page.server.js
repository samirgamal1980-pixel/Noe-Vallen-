import { fail } from '@sveltejs/kit';
import { unsubscribeReminder } from '$lib/server/checkout-reminders.js';

export function load({ url }) {
	return { token: url.searchParams.get('token') || '', seo: { title: 'Unsubscribe from checkout reminders', noindex: true } };
}

export const actions = {
	default: async ({ request }) => {
		const form = await request.formData();
		if (!await unsubscribeReminder(String(form.get('token') || ''))) return fail(400, { message: 'This link is invalid or has expired. Contact us for help.' });
		return { done: true };
	}
};
