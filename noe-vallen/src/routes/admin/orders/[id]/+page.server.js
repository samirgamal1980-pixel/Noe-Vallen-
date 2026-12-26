import { error, fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { cancelUnpaidShopOrder, orderItems, event, mailShipped, mailConfirmation, markWhatsAppPaid } from '$lib/server/orders.js';
import { str } from '$lib/server/admin.js';

export async function load({ params }) {
	const [o] = await sql`select * from orders where id = ${params.id}`.catch(() => []);
	if (!o) error(404, 'Order not found');
	const [items, events] = await Promise.all([orderItems(o.id), sql`select kind, detail, created_at from order_events where order_id = ${o.id} order by created_at desc`]);
	let request = null;
	if (o.bespoke_request_id) [request] = await sql`select id, ref from bespoke_requests where id = ${o.bespoke_request_id}`;
	return { o, items, events, request };
}

export const actions = {
	whatsappPaid: async ({ params, locals }) => {
		const user = await locals.user();
		const marked = await markWhatsAppPaid(params.id, user.email);
		if (!marked) return fail(409, { message: 'Only pending WhatsApp orders can be marked as paid.' });
		return { done: 'WhatsApp payment confirmed and order marked as paid.' };
	},
	ship: async ({ request, params, locals }) => {
		const f = await request.formData();
		const tracking = str(f, 'tracking', 200);
		const [o] = await sql`update orders set status = 'shipped', tracking = ${tracking || null}, updated_at = now() where id = ${params.id} and status = 'paid' returning *`;
		if (!o) return fail(409, { message: 'Only paid orders can be marked as shipped.' });
		const state = f.get('email') === 'yes' ? await mailShipped(o) : 'not sent';
		await event(o.id, 'shipped', `Shipped${tracking ? `, tracking ${tracking}` : ''}. Customer email: ${state}. By ${(await locals.user()).email}`);
		return { done: 'Marked as shipped.' };
	},
	status: async ({ request, params, locals }) => {
		const f = await request.formData();
		const to = str(f, 'to', 20);
		const allowed = { completed: ['paid', 'shipped'], refunded: ['paid', 'shipped', 'completed'] };
		const actor = (await locals.user()).email;
		const note = str(f, 'note', 500);
		if (to === 'cancelled') {
			const [existing] = await sql`select kind from orders where id = ${params.id}`;
			if (!existing) return fail(404, { message: 'Order not found.' });
			let cancelled = false;
			if (existing.kind === 'shop') {
				cancelled = await cancelUnpaidShopOrder(params.id);
			} else {
				const [o] = await sql`update orders set status = 'cancelled', updated_at = now()
					where id = ${params.id} and status in ('pending', 'failed') returning id`;
				cancelled = !!o;
			}
			if (!cancelled) return fail(409, { message: 'This change is not possible for the order as it is now.' });
			await event(params.id, to, `Marked ${to}${note ? `: ${note}` : ''}. By ${actor}`);
			return { done: `Marked as ${to}.` };
		}
		if (!allowed[to]) return fail(422, { message: 'Unknown status.' });
		const [o] = await sql`update orders set status = ${to},
			refunded_at = case when ${to} = 'refunded' then now() else refunded_at end,
			updated_at = now() where id = ${params.id} and status = any(${allowed[to]}) returning id`;
		if (!o) return fail(409, { message: 'This change is not possible for the order as it is now.' });
		await event(o.id, to, `Marked ${to}${note ? `: ${note}` : ''}. By ${actor}${to === 'refunded' ? '. Refund through the original payment method before recording this full refund.' : ''}`);
		return { done: `Marked as ${to}.` };
	},
	resend: async ({ params }) => {
		const [o] = await sql`select * from orders where id = ${params.id}`;
		if (!['paid', 'shipped', 'completed'].includes(o?.status) || o.kind !== 'shop') return fail(409, { message: 'Only paid shop orders have a confirmation.' });
		const state = await mailConfirmation(o);
		await event(o.id, 'email', `Confirmation sent again: ${state}`);
		return { done: `Confirmation email: ${state}.` };
	},
	note: async ({ request, params, locals }) => {
		const f = await request.formData();
		const note = str(f, 'note', 2000);
		if (!note) return fail(422, { message: 'Write the note first.' });
		await event(params.id, 'note', `${note} (${(await locals.user()).email})`);
		return { done: 'Note added.' };
	}
};
