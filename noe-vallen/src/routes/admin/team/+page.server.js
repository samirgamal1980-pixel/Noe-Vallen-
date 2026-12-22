import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
export async function load({ locals }) {
	return { me: await locals.user(), rows: await sql`select id, email, full_name, role from profiles where role <> 'customer' order by role desc, email` };
}
export const actions = {
	add: async ({ request, locals }) => {
		const me = await locals.user();
		if (me.role !== 'owner') return fail(403, { message: 'Only the owner can change the team.' });
		const email = String((await request.formData()).get('email') || '').trim().toLowerCase();
		const [p] = await sql`update profiles set role = 'staff' where lower(email) = ${email} and role = 'customer' returning email`;
		if (!p) return fail(404, { message: 'No customer account with this address. Ask them to create an account first, then add them here.' });
		return { done: `${p.email} is now on the team.` };
	},
	remove: async ({ request, locals }) => {
		const me = await locals.user();
		if (me.role !== 'owner') return fail(403, { message: 'Only the owner can change the team.' });
		const id = String((await request.formData()).get('id'));
		if (id === me.id) return fail(422, { message: 'You cannot remove yourself.' });
		await sql`update profiles set role = 'customer' where id = ${id} and role = 'staff'`;
		return { done: 'Removed from the team.' };
	}
};
