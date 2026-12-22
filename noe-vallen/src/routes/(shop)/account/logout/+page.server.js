import { redirect } from '@sveltejs/kit';
export const load = () => redirect(303, '/account');
export const actions = {
	default: async ({ locals }) => {
		await locals.supabase.auth.signOut();
		redirect(303, '/');
	}
};
