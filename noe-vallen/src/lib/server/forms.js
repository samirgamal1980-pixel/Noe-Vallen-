// Newsletter sign-ups (confirmed by email), contact messages and back-in-stock alerts.
import { sql } from './db.js';
import { visibleProduct } from './storefront-visibility.js';
import { send, abs, teamAddress, button } from './mail.js';
import { esc, paras } from '$lib/util.js';

export async function subscribe(email, source) {
	email = email.trim().toLowerCase();
	const [row] = await sql`insert into subscribers (email, source) values (${email}, ${source || null})
		on conflict ((lower(email))) do update set source = coalesce(subscribers.source, excluded.source)
		returning *, (xmax = 0) as fresh`;
	if (row.status === 'confirmed') return 'already';
	if (row.status === 'unsubscribed') await sql`update subscribers set status = 'pending', token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where id = ${row.id}`;
	const [r] = await sql`select token from subscribers where id = ${row.id}`;
	await send({
		to: email,
		subject: 'Confirm your subscription',
		heading: 'One more step',
		body: paras('Confirm your address to receive our letters: new collections, stories and selected releases.') + button(abs(`/newsletter/confirm?token=${r.token}`), 'Confirm my subscription') + paras('If you did not sign up, ignore this email and nothing will be sent.')
	});
	return 'sent';
}

export async function confirm(token) {
	if (!/^[0-9a-f]{64}$/.test(token || '')) return null;
	const [r] = await sql`update subscribers set status = 'confirmed', confirmed_at = coalesce(confirmed_at, now()) where token = ${token} and status <> 'unsubscribed' returning *`;
	return r || null;
}

export async function unsubscribe(token) {
	if (!/^[0-9a-f]{64}$/.test(token || '')) return null;
	const [r] = await sql`update subscribers set status = 'unsubscribed', unsubscribed_at = now() where token = ${token} returning *`;
	return r || null;
}

export async function contact(m) {
	await sql`insert into contact_messages (name, email, topic, order_ref, message) values (${m.name}, ${m.email}, ${m.topic || null}, ${m.order || null}, ${m.message})`;
	const to = await teamAddress('contact');
	if (!to) return 'logged';
	return send({
		to,
		subject: `Contact: ${m.topic || 'message'} from ${m.name}`,
		heading: m.topic || 'A message from the website',
		body: `<p><b>${esc(m.name)}</b> &lt;${esc(m.email)}&gt;${m.order ? `<br>Order ${esc(m.order)}` : ''}</p>` + paras(m.message),
		replyTo: m.email
	});
}

export async function wantStock(email, variantId) {
	const [v] = await sql`select v.id, v.stock - v.reserved as stock, p.status from variants v join products p on p.id = v.product_id where v.id = ${variantId} and ${visibleProduct()}`;
	if (!v || v.status !== 'active') return 'gone';
	await sql`insert into stock_alerts (email, variant_id) values (${email.trim().toLowerCase()}, ${variantId}) on conflict do nothing`;
	return 'ok';
}

/** Email everyone waiting for a size that is back in stock. */
export async function sendStockAlerts() {
	const due = await sql`select a.id, a.email, v.colour, v.size, p.title, p.slug from stock_alerts a
		join variants v on v.id = a.variant_id join products p on p.id = v.product_id
		where a.sent_at is null and v.stock - v.reserved > 0 and p.status = 'active' and ${visibleProduct()} limit 200`;
	for (const a of due) {
		const what = [a.title, a.colour, a.size].filter(Boolean).join(', ');
		await send({
			to: a.email,
			subject: `Back in stock: ${a.title}`,
			heading: 'It is back',
			body: paras(`${what} is available again. Stock is limited, so we cannot hold it for you.`) + button(abs(`/products/${a.slug}`), 'See the piece'),
			foot: 'You asked us to tell you when this size returned. We send this email once.'
		});
		await sql`update stock_alerts set sent_at = now() where id = ${a.id}`;
	}
	return due.length;
}
