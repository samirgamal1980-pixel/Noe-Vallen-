import { error, fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { normalizeDiscountCode } from '$lib/discounts.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function load({ locals }) {
	if ((await locals.user())?.role !== 'owner') error(403, 'Only the owner can manage discounts.');
	const rows = await sql`select d.id, d.code, d.percent, d.active, d.max_uses,
		to_char(d.expires_at at time zone 'UTC', 'YYYY-MM-DD') as expires_on,
		(select count(*)::int from orders o where o.discount_code_id = d.id and o.status <> 'cancelled') as uses
		from discount_codes d order by d.created_at desc`;
	return { rows };
}

export const actions = {
	save: async ({ request, locals }) => {
		if ((await locals.user())?.role !== 'owner') return fail(403, { message: 'Only the owner can manage discounts.' });
		const form = await request.formData();
		const id = String(form.get('id') || '');
		const code = normalizeDiscountCode(form.get('code'));
		const percentText = String(form.get('percent') || '');
		const maxText = String(form.get('max_uses') || '').trim();
		const date = String(form.get('expires_on') || '').trim();
		const active = form.get('active') === 'yes';
		const percent = Number(percentText);
		const maxUses = maxText ? Number(maxText) : null;
		if (id && !UUID.test(id)) return fail(422, { message: 'Invalid discount record.' });
		if (!id && !code) return fail(422, { message: 'Use 3–32 letters, numbers, hyphens or underscores for the code.' });
		if (!/^\d+$/.test(percentText) || !Number.isInteger(percent) || percent < 1 || percent > 99) return fail(422, { message: 'Choose a whole percentage from 1 to 99.' });
		if (maxText && (!/^\d+$/.test(maxText) || !Number.isSafeInteger(maxUses) || maxUses < 1 || maxUses > 2147483647)) return fail(422, { message: 'Enter a valid maximum number of uses.' });
		if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date)) {
			return fail(422, { message: 'Choose a valid expiry date.' });
		}
		const expiry = date ? `${date}T23:59:59.999Z` : null;
		if (!id) {
			const [created] = await sql`insert into discount_codes (code, percent, expires_at, max_uses)
				values (${code}, ${percent}, ${expiry}::timestamptz, ${maxUses})
				on conflict (code) do nothing returning id`;
			if (!created) return fail(422, { message: 'This discount code already exists.' });
			return { saved: 'Discount created inactive. Enable it when you are ready.' };
		}
		const updated = await sql.begin(async (tx) => {
			const [row] = await tx`select id from discount_codes where id = ${id}::uuid for update`;
			if (!row) return 'missing';
			const [count] = await tx`select count(*)::int as uses from orders where discount_code_id = ${id}::uuid and status <> 'cancelled'`;
			if (maxUses !== null && maxUses < count.uses) return 'uses';
			await tx`update discount_codes set percent = ${percent}, active = ${active}, max_uses = ${maxUses},
				expires_at = ${expiry}::timestamptz, updated_at = now() where id = ${id}::uuid`;
			return 'saved';
		});
		if (updated === 'missing') return fail(404, { message: 'Discount not found.' });
		if (updated === 'uses') return fail(422, { message: 'The maximum cannot be lower than the number of existing uses.' });
		return { saved: 'Discount updated.' };
	}
};
