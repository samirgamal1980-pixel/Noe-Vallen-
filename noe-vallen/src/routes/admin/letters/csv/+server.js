import { sql } from '$lib/server/db.js';
import { abs } from '$lib/server/mail.js';

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export async function GET() {
	const rows = await sql`select email, confirmed_at, source, token from subscribers where status = 'confirmed' order by confirmed_at`;
	const csv = ['email,confirmed_at,source,unsubscribe_link', ...rows.map((r) => [r.email, r.confirmed_at?.toISOString(), r.source, abs(`/newsletter/unsubscribe?token=${r.token}`)].map(cell).join(','))].join('\r\n');
	return new Response('\ufeff' + csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="newsletter.csv"', 'cache-control': 'no-store' } });
}
