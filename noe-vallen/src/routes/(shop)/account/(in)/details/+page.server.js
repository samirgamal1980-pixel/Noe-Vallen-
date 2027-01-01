import { fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { supabaseAdmin } from '$lib/server/supabase.js';
import { reminderPreference, remindersEnabled, reminderStorageAvailable, updateReminderPreference } from '$lib/server/checkout-reminders.js';

export async function load({ locals }) {
	const user = await locals.user();
	if (!user) redirect(303, '/account/login?next=%2Faccount%2Fdetails');
	return { remindersAvailable: remindersEnabled(), reminderOptIn: await reminderPreference(user) };
}

export const actions = {
	reminders: async ({ request, locals, cookies, url }) => {
		const user = await locals.user();
		if (!user) redirect(303, '/account/login?next=%2Faccount%2Fdetails');
		const form = await request.formData();
		const enabled = form.get('reminders') === 'yes';
		if ((!remindersEnabled() && enabled) || !await reminderStorageAvailable()) return fail(503, { message: 'Checkout reminders are not available right now.' });
		await updateReminderPreference(user, enabled, cookies, url);
		return { saved: 'reminders' };
	},
	profile: async ({ request, locals }) => {
		const u = await locals.user();
		const f = await request.formData();
		const name = String(f.get('name') || '').trim().slice(0, 120);
		const phone = String(f.get('phone') || '').trim().slice(0, 40);
		await sql`update profiles set full_name = ${name || null}, phone = ${phone || null} where id = ${u.id}`;
		return { saved: 'profile' };
	},
	password: async ({ request, locals }) => {
		const f = await request.formData();
		const password = String(f.get('password') || '');
		if (password.length < 8) return fail(422, { message: 'Choose a password of at least 8 characters.' });
		const { error } = await locals.supabase.auth.updateUser({ password });
		if (error) return fail(400, { message: 'The password could not be changed. Sign out, sign in again, and try once more.' });
		return { saved: 'password' };
	},
	delete: async ({ request, locals }) => {
		const u = await locals.user();
		const f = await request.formData();
		if (String(f.get('confirm') || '').trim().toUpperCase() !== 'DELETE') return fail(422, { message: 'Type DELETE to confirm.' });
		if (u.role === 'owner') return fail(403, { message: 'The shop owner account cannot be deleted here.' });
		// orders stay for the shop's accounts, without the link to this account
		await sql`delete from wishlist where user_id = ${u.id}`;
		const { error } = await supabaseAdmin().auth.admin.deleteUser(u.id);
		if (error) return fail(500, { message: 'The account could not be deleted. Write to us and we will do it.' });
		await locals.supabase.auth.signOut().catch(() => {});
		redirect(303, '/?account=deleted');
	}
};
