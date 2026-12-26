import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { ROLE_LABELS, STAFF_ROLES } from '$lib/admin-permissions.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function load({ locals }) {
	return { me: await locals.user(), rows: await sql`select id, email, full_name, role from profiles where role <> 'customer' order by role desc, email` };
}
export const actions = {
	add: async ({ request, locals }) => {
		const me = await locals.user();
		if (me?.role !== 'owner') return fail(403, { message: 'Only the owner can change the team.' });
		const form = await request.formData();
		const email = String(form.get('email') || '').trim().toLowerCase();
		const role = String(form.get('role') || '');
		if (!STAFF_ROLES.includes(role)) return fail(422, { message: 'Choose a valid team role.' });
		const p = await sql.begin(async (tx) => {
			const [member] = await tx`update profiles set role = ${role}
				where lower(email) = ${email} and role = 'customer' returning id, email`;
			if (!member) return null;
			await tx`insert into role_audit_log (actor_id, target_id, old_role, new_role)
				values (${me.id}::uuid, ${member.id}::uuid, 'customer', ${role})`;
			return member;
		});
		if (!p) return fail(404, { message: 'No customer account with this address. Ask them to create an account first, then add them here.' });
		return { done: `${p.email} is now a ${ROLE_LABELS[role]}.` };
	},
	changeRole: async ({ request, locals }) => {
		const me = await locals.user();
		if (me?.role !== 'owner') return fail(403, { message: 'Only the owner can change the team.' });
		const form = await request.formData();
		const id = String(form.get('id') || '');
		const role = String(form.get('role') || '');
		if (!UUID.test(id) || id === me.id) return fail(422, { message: 'Choose a valid team member.' });
		if (!STAFF_ROLES.includes(role)) return fail(422, { message: 'Choose a valid team role.' });
		const member = await sql.begin(async (tx) => {
			const [current] = await tx`select id, email, role from profiles where id = ${id}::uuid
				and role in ('staff', 'super_admin', 'store_manager', 'marketing_manager', 'support_agent') for update`;
			if (!current || current.role === role) return current ? { ...current, unchanged: true } : null;
			await tx`update profiles set role = ${role} where id = ${id}::uuid`;
			await tx`insert into role_audit_log (actor_id, target_id, old_role, new_role)
				values (${me.id}::uuid, ${id}::uuid, ${current.role}, ${role})`;
			return current;
		});
		if (!member) return fail(404, { message: 'That team member could not be found.' });
		if (member.unchanged) return { done: `${member.email} already has that role.` };
		return { done: `${member.email} is now a ${ROLE_LABELS[role]}.` };
	},
	remove: async ({ request, locals }) => {
		const me = await locals.user();
		if (me?.role !== 'owner') return fail(403, { message: 'Only the owner can change the team.' });
		const id = String((await request.formData()).get('id') || '');
		if (!UUID.test(id)) return fail(422, { message: 'Choose a valid team member.' });
		if (id === me.id) return fail(422, { message: 'You cannot remove yourself.' });
		const member = await sql.begin(async (tx) => {
			const [current] = await tx`select id, role from profiles where id = ${id}::uuid
				and role in ('staff', 'super_admin', 'store_manager', 'marketing_manager', 'support_agent') for update`;
			if (!current) return null;
			await tx`update profiles set role = 'customer' where id = ${id}::uuid`;
			await tx`insert into role_audit_log (actor_id, target_id, old_role, new_role)
				values (${me.id}::uuid, ${id}::uuid, ${current.role}, 'customer')`;
			return current;
		});
		if (!member) return fail(404, { message: 'That team member could not be found.' });
		return { done: `${ROLE_LABELS[member.role] || 'Team member'} removed.` };
	}
};
