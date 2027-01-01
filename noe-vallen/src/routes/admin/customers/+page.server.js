import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

export async function load({ locals, url }) {
	const user = await locals.user();
	if (!canAccessAdminPath(user?.role, '/admin/customers')) error(403, 'Your team role does not have access to customers.');
	const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
	const pattern = `%${q.replace(/[%_\\]/g, (character) => '\\' + character)}%`;
	const rows = await sql`with customers as (
			select lower(email) as key, min(email) as email, min(full_name) as name, true as registered
			from profiles where role = 'customer' and email <> '' group by lower(email)
			union all
			select lower(email) as key, min(email) as email, min(shipping_address->>'name') as name, false as registered
			from orders where kind = 'shop' and email <> '' group by lower(email)
		), combined as (
			select key, min(email) as email, max(name) as name, bool_or(registered) as registered
			from customers group by key
		)
		select c.email, c.name, c.registered,
			(select count(*)::int from orders o where o.kind = 'shop' and lower(o.email) = c.key) as orders
		from combined c where c.email ilike ${pattern} or coalesce(c.name, '') ilike ${pattern}
		order by c.email limit 100`;
	return { q, rows };
}
