import { error, fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';
import { setStatus, saveQuote, sendPaymentLink, eraseRequest, eventRow, stagesPaid, FormError, STATUS_COPY, STATUSES, MEASURE_LABELS } from '$lib/server/bespoke.js';
import { provider } from '$lib/server/payments.js';
import { str, cents } from '$lib/server/admin.js';
import { countryName } from '$lib/util.js';

export async function load({ params }) {
	const [r] = await sql`select * from bespoke_requests where id = ${params.id}`.catch(() => []);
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
		conf: s.bespoke, currency: r.quote?.currency || s.site.currency, payments: !!provider()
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
			await setStatus(params.id, str(f, 'status', 60), { email: f.get('email') === 'yes', message: str(f, 'message', 4000), author: await who(locals) });
			return { done: 'Status saved.' };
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
			const stages = JSON.parse(String(f.get('stages') || '[]')).map((s) => ({ label: s.label, amount: cents(s.amount), due: s.due }));
			await saveQuote(params.id, { total: cents(f.get('total')), summary: str(f, 'summary', 4000), stages }, { email: f.get('send') === 'yes', author: await who(locals) });
			return { done: f.get('send') === 'yes' ? 'Quotation saved and emailed.' : 'Quotation saved.' };
		}),
	link: ({ request, params, locals }) =>
		run(async () => {
			const f = await request.formData();
			const o = await sendPaymentLink(params.id, parseInt(f.get('stage'), 10), await who(locals));
			return { done: `Payment link ${o.number} emailed.` };
		}),
	delete: async ({ request, params }) => {
		const f = await request.formData();
		if (str(f, 'confirm') !== 'DELETE') return fail(422, { message: 'Type DELETE to confirm.' });
		await eraseRequest(params.id);
		redirect(303, '/admin/bespoke');
	}
};
