import { sql } from '$lib/server/db.js';
import { MEASURE_LABELS } from '$lib/server/bespoke.js';

export async function load({ locals }) {
	const u = await locals.user();
	const rows = await sql`select id, ref, status, occasion, design, budget, units, measurements, quote, created_at from bespoke_requests
		where user_id = ${u.id} or lower(email) = ${u.email.toLowerCase()} order by created_at desc`;
	const pays = rows.length ? await sql`select number, access_key, status, total, currency, bespoke_request_id, bespoke_stage from orders where bespoke_request_id = any(${rows.map((r) => r.id)}) and status in ('pending', 'completed')` : [];
	return {
		requests: rows.map((r) => ({
			ref: r.ref, status: r.status, occasion: r.occasion, style: r.design?.style || [], budget: r.budget, created_at: r.created_at,
			measurements: Object.entries(r.measurements || {}).map(([k, v]) => [MEASURE_LABELS[k] || k, `${v} ${r.units}`]),
			stages: (r.quote?.stages || []).map((s, n) => {
				const o = pays.find((p) => p.bespoke_request_id === r.id && p.bespoke_stage === n && p.total === s.amount);
				return { ...s, currency: r.quote.currency, paid: o?.status === 'completed', link: o?.status === 'pending' ? `/order/${o.number}?key=${o.access_key}` : null };
			})
		}))
	};
}
