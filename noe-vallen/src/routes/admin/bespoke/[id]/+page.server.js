import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';
import { setStatus, saveQuote, sendPaymentLink, eraseRequest, eventRow, stagesPaid, FormError, STATUS_COPY, STATUSES, MEASURE_LABELS } from '$lib/server/bespoke.js';
import { provider } from '$lib/server/payments.js';
import { str } from '$lib/server/admin.js';
import { bespokeAmount } from '$lib/bespoke-amount.js';
import { countryName } from '$lib/util.js';
import { env } from '$env/dynamic/private';

export async function load({ params }) {
	const [r] = await sql`select * from bespoke_requests where id = ${params.id}`;
	if (!r) error(404, 'Request not found');
	const [images, events, orders, s] = await Promise.all([
		sql`select id, name, size from bespoke_images where request_id = ${r.id} order by created_at`,
		sql`select kind, detail, author, created_at from bespoke_events where request_id = ${r.id} order by created_at desc`,
		sql`select id, number, status, total, bespoke_stage from orders where bespoke_request_id = ${r.id} order by created_at`,
		settings()
	]);
	const paid = await stagesPaid(r.id);
	return {
		r: { ...r, country_name: r.country ? countryName(r.country) : '' },
		images, events, orders, paid: [...paid],
		statuses: STATUSES, copy: STATUS_COPY, labels: MEASURE_LABELS,
		conf: s.bespoke, currency: r.quote?.currency || s.site.currency, payments: !!provider(), mailConfigured: !!env.SMTP_HOST
	};
}

const who = async (locals) => (await locals.user()).email;
const run = async (f) => {
	try {
		return await f();
	} catch (e) {
		if (e instanceof FormError) return fail(422, { message: e.message });
		throw e;
	}
};

export const actions = {
	status: ({ request, params, locals }) =>
		run(async () => {
			const f = await request.formData();
			const { mail } = await setStatus(params.id, str(f, 'status', 60), { email: f.get('email') === 'yes', message: str(f, 'message', 4000), author: await who(locals) });
			if (mail && mail !== 'sent') return { warning: mail === 'logged' ? 'Status saved, but the email was not sent: SMTP is not configured.' : 'Status saved, but the email failed. Check the mail settings and try again.' };
			return { done: mail === 'sent' ? 'Status saved and email sent.' : 'Status saved.' };
		}),
	note: ({ request, params, locals }) =>
		run(async () => {
			const f = await request.formData();
			const note = str(f, 'note', 4000);
			if (!note) throw new FormError('Write the note first.');
			await eventRow(params.id, 'note', note, await who(locals));
			return { done: 'Note added.' };
		}),
	quote: ({ request, params, locals }) =>
		run(async () => {
			const f = await request.formData();
			const [[r], s] = await Promise.all([sql`select quote from bespoke_requests where id = ${params.id}`, settings()]);
			if (!r) throw new FormError('This request no longer exists.');
			const currency = r.quote?.currency || s.site.currency;
			const total = bespokeAmount(f.get('total'), currency);
			if (total === null) throw new FormError('Enter a valid total, for example 3000 or 3000.50. Do not use thousands separators.');
			let input;
			try {
				input = JSON.parse(String(f.get('stages') || '[]'));
			} catch {
				throw new FormError('The payments could not be read. Reload the page and try again.');
			}
			if (!Array.isArray(input) || input.some((stage) => !stage || typeof stage !== 'object')) throw new FormError('The payments could not be read. Reload the page and try again.');
			const stages = input.map((stage) => ({ label: stage.label, amount: bespokeAmount(stage.amount, currency), due: stage.due }));
			const { mail } = await saveQuote(params.id, { total, summary: str(f, 'summary', 4000), stages }, { email: f.get('send') === 'yes', author: await who(locals) });
			if (mail && mail !== 'sent') return { warning: mail === 'logged' ? 'Quotation saved, but the proposal was not sent: SMTP is not configured.' : 'Quotation saved, but the proposal email failed. Check the mail settings and try again.' };
			return { done: mail === 'sent' ? 'Quotation saved and proposal emailed.' : 'Quotation saved.' };
		}),
	link: ({ request, params, locals }) =>
		run(async () => {
			const f = await request.formData();
			const { order, mail } = await sendPaymentLink(params.id, parseInt(f.get('stage'), 10), await who(locals));
			if (mail !== 'sent') return { warning: mail === 'logged' ? `Payment link ${order.number} created, but the email was not sent: SMTP is not configured.` : `Payment link ${order.number} created, but the email failed. Check the mail settings and try again.` };
			return { done: `Payment link ${order.number} emailed.` };
		}),
	delete: async ({ request, params }) => {
		const f = await request.formData();
		if (str(f, 'confirm') !== 'DELETE') return fail(422, { message: 'Type DELETE to confirm.' });
		await eraseRequest(params.id);
		redirect(303, '/admin/bespoke');
	}
};
