import { fail, redirect } from '@sveltejs/kit';

export async function load({ locals }) {
	if (!(await locals.user())) redirect(303, '/account/forgot?expired=1');
	return { seo: { title: 'Choose a new password', noindex: true } };
}
export const actions = {
	default: async ({ request, locals }) => {
		const f = await request.formData();
		const password = String(f.get('password') || '');
		if (password.length < 8) return fail(422, { message: 'Choose a password of at least 8 characters.' });
		const { error } = await locals.supabase.auth.updateUser({ password });
		if (error) return fail(400, { message: error.code === 'same_password' ? 'Choose a password you have not used before.' : 'The password could not be changed. Ask for a new link and try again.' });
		redirect(303, '/account?password=changed');
	}
};
