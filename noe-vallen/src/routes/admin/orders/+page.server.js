import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { markWhatsAppPaid } from '$lib/server/orders.js';
import { str } from '$lib/server/admin.js';
import { ReminderError, reminderCandidates, reminderMailProblem, remindersEnabled, sendCheckoutReminder } from '$lib/server/checkout-reminders.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function load({ url }) {
	const requestedStatus = url.searchParams.get('status');
	const status = ['open', 'pending', 'shipped', 'completed', 'cancelled', 'refunded', 'failed', 'all'].includes(requestedStatus) ? requestedStatus : 'open';
	const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
	const like = '%' + q.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
	const n = /^\d{1,9}$/.test(q) ? Number(q) : 0;
	const rows = await sql`select o.id, o.number, o.kind, o.email, o.status, o.payment_provider, o.total, o.currency, o.created_at, o.shipping_address->>'name' as name,
			(select coalesce(sum(quantity), 0)::int from order_items i where i.order_id = o.id) as pieces
		from orders o
		where (${status} = 'all' or (${status} = 'open' and o.status = 'paid') or o.status = ${status})
		and (${q} = '' or o.email ilike ${like} or o.shipping_address->>'name' ilike ${like} or o.number = ${n})
		order by o.created_at desc limit 300`;
	const counts = await sql`select status, count(*)::int as n from orders group by status`;
	return {
		rows, status, q, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])),
		remindersEnabled: remindersEnabled(),
		reminderProblem: remindersEnabled() ? reminderMailProblem() : null,
		reminders: await reminderCandidates()
	};
}

export const actions = {
	reminder: async ({ request, locals }) => {
		const form = await request.formData();
		try {
			const state = await sendCheckoutReminder(str(form, 'id', 36), (await locals.user()).email);
			if (state === 'failed') return fail(502, { message: 'The reminder email failed. Check your email settings before retrying.' });
			if (state !== 'sent') return fail(409, { message: 'The reminder was cancelled because the customer or bag is no longer eligible.' });
			return { done: 'Checkout reminder sent.' };
		} catch (error) {
			if (error instanceof ReminderError) return fail(409, { message: error.message });
			throw error;
		}
	},
	whatsappPaid: async ({ request, locals }) => {
		const form = await request.formData();
		const id = str(form, 'id', 36);
		if (!UUID.test(id)) return fail(422, { message: 'A valid order is required.' });
		const user = await locals.user();
		const marked = await markWhatsAppPaid(id, user.email);
		if (!marked) return fail(409, { message: 'Only pending WhatsApp orders can be confirmed.' });
		return { done: 'WhatsApp payment confirmed.' };
	}
};
