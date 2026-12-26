import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

export async function load({ locals }) {
	const user = await locals.user();
	if (!canAccessAdminPath(user?.role, '/admin/visitors')) error(403, 'Your team role does not have access to visitor analytics.');

	const [daily, monthly, pageViews, pages, products] = await Promise.all([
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
			group by m.month order by m.month`,
		sql`select count(*)::int as views from site_view_events
			where viewed_at >= current_date - interval '29 days' and viewed_at < current_date + interval '1 day'`,
		sql`select page_path, count(distinct visitor_id)::int as visitors, count(*)::int as views from site_view_events
			where viewed_at >= current_date - interval '29 days' and viewed_at < current_date + interval '1 day'
			group by page_path order by views desc, page_path limit 25`,
		sql`select e.product_slug as slug, coalesce(max(p.title), e.product_slug) as title,
				count(distinct e.visitor_id)::int as visitors, count(*)::int as views
			from site_view_events e left join products p on p.id = e.product_id
			where e.product_slug is not null
				and e.viewed_at >= current_date - interval '29 days' and e.viewed_at < current_date + interval '1 day'
			group by e.product_slug order by views desc, e.product_slug limit 25`
	]);
	return { daily, monthly, pageViews: Number(pageViews[0]?.views || 0), pages, products };
}
