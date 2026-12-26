import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';

export async function load({ locals }) {
	const user = await locals.user();
	if (user?.role !== 'owner') error(403, 'Visitor analytics are restricted to the shop owner.');

	const [daily, monthly] = await Promise.all([
		sql`select d.day::date::text as period, count(v.visitor_id)::int as visitors
			from generate_series(current_date - 29, current_date, interval '1 day') as d(day)
			left join site_visitor_days v on v.visited_on = d.day::date
			group by d.day order by d.day`,
		sql`select m.month::date::text as period, count(distinct v.visitor_id)::int as visitors
			from generate_series(
				date_trunc('month', current_date) - interval '11 months',
				date_trunc('month', current_date),
				interval '1 month'
			) as m(month)
			left join site_visitor_days v
				on v.visited_on >= m.month::date and v.visited_on < (m.month + interval '1 month')::date
			group by m.month order by m.month`
	]);
	return { daily, monthly };
}
