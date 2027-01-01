// The bespoke atelier: requests from the eight-step form, the desk's statuses, notes,
// quotations and payment links. Measurements and images never leave the desk.
import crypto from 'node:crypto';
import { sql } from './db.js';
import { settings, STATUSES } from './settings.js';
import { storage } from './supabase.js';
import { send, abs, table, teamAddress, button } from './mail.js';
import { provider } from './payments.js';
import { sniff } from './images.js';
import { esc, paras, money, isEmail, date } from '$lib/util.js';

export { STATUSES };
export const MAX_IMAGES = 10;
export const IMAGE_BYTES = 10 * 1024 * 1024;
const LISTS = ['style', 'neckline', 'sleeves', 'fit', 'details', 'fabric', 'color'];
const TEXTS = ['occasion_note', 'style_note', 'length', 'shape_note', 'fabric_note', 'image_links', 'measure_choice', 'delivery_date', 'timing_note', 'notes', 'locale'];
const MEASURES = ['bust', 'waist', 'hips', 'shoulders', 'length', 'height'];
export const MEASURE_LABELS = { bust: 'Bust', waist: 'Waist', hips: 'Hips', shoulders: 'Shoulder width', length: 'Dress length', height: 'Height' };

export class FormError extends Error {
	constructor(msg, field) {
		super(msg);
		this.field = field;
	}
}

const text = (v, n = 2000) => (typeof v === 'string' && v.trim() ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n) : null);

/** Check and tidy what the form sent. Throws FormError for the customer. */
export function cleanRequest(d, countries) {
	if (!d || typeof d !== 'object') throw new FormError('The request could not be read. Reload the page and send it again.');
	const name = text(d.name, 200);
	const email = text(d.email, 200)?.toLowerCase();
	const country = text(d.country, 2);
	const occasion = text(d.occasion, 200);
	if (!name) throw new FormError('Enter your full name.', 'name');
	if (!email || !isEmail(email)) throw new FormError('Enter an email address, for example name@example.com.', 'email');
	if (!country || !countries.includes(country)) throw new FormError('Choose your country.', 'country');
	if (!occasion) throw new FormError('Choose the occasion for your dress.', 'occasion');
	if (d.consent !== 'yes') throw new FormError('Tick the consent box so we may answer your request.', 'consent');
	const phone = text(d.phone, 60);
	if (d.contact_by === 'Phone' && !phone) throw new FormError('Enter a phone number, or choose email as your contact method.', 'phone');
	const design = {};
	for (const k of TEXTS) if (text(d[k])) design[k] = text(d[k]);
	for (const k of LISTS) if (Array.isArray(d[k])) design[k] = d[k].filter((x) => typeof x === 'string').map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
	if (design.delivery_date && !/^\d{4}-\d\d-\d\d$/.test(design.delivery_date)) delete design.delivery_date;
	const measurements = {};
	for (const k of MEASURES) {
		const v = text(d['m_' + k], 20);
		if (!v) continue;
		const n = parseFloat(v.replace(',', '.'));
		if (!(n > 0) || n > 500) throw new FormError('Enter measurements as numbers, for example 92 or 36.5.', 'm_' + k);
		measurements[k] = Math.round(n * 100) / 100;
	}
	const ev = text(d.event_date, 10);
	return {
		name,
		email,
		phone,
		country,
		contact_pref: d.contact_by === 'Phone' ? 'Phone' : 'Email',
		occasion,
		event_date: ev && /^\d{4}-\d\d-\d\d$/.test(ev) ? ev : null,
		budget: text(d.budget, 120),
		units: d.unit === 'in' ? 'in' : 'cm',
		measurements,
		design
	};
}

/** Check uploaded files by their bytes. files: File objects from the form. */
export async function readImages(files) {
	if (files.length > MAX_IMAGES) throw new FormError(`Attach up to ${MAX_IMAGES} images.`);
	const out = [];
	for (const f of files) {
		const name = String(f.name || 'image').replace(/[^\w. -]/gu, '').slice(0, 80) || 'image';
		if (f.size > IMAGE_BYTES) throw new FormError(`${name} is larger than 10 MB.`);
		const buf = Buffer.from(await f.arrayBuffer());
		const type = sniff(buf);
		if (!type) throw new FormError(`${name} is not an image we can open. Use JPG, PNG, WebP or HEIC.`);
		out.push({ name, buf, type });
	}
	return out;
}

export const eventRow = (id, kind, detail, author = null) =>
	sql`insert into bespoke_events (request_id, kind, detail, author) values (${id}, ${kind}, ${detail}, ${author})`;

export async function createRequest(c, images, user) {
	const [r] = await sql`insert into bespoke_requests (user_id, name, email, phone, country, contact_pref, occasion, event_date, design, budget, units, measurements)
		values (${user?.id || null}, ${c.name}, ${c.email}, ${c.phone}, ${c.country}, ${c.contact_pref}, ${c.occasion}, ${c.event_date}, ${sql.json(c.design)}, ${c.budget}, ${c.units}, ${sql.json(c.measurements)})
		returning *`;
	let stored = 0;
	for (const im of images) {
		const path = `${r.id}/${crypto.randomBytes(16).toString('hex')}`;
		const { error } = await storage('bespoke').upload(path, im.buf, { contentType: im.type, upsert: false });
		if (error) {
			console.error('[bespoke image]', error.message);
			continue;
		}
		await sql`insert into bespoke_images (request_id, path, name, mime, size) values (${r.id}, ${path}, ${im.name}, ${im.type}, ${im.buf.length})`;
		stored++;
	}
	await eventRow(r.id, 'created', stored ? `${stored} image${stored === 1 ? '' : 's'} attached` : 'Request received');
	const a = await mailReceived(r);
	const b = await mailTeam(r, stored);
	await eventRow(r.id, 'email', `Confirmation to the customer: ${a}${b ? `. Notice to the team: ${b}` : ''}`);
	return r;
}

const foot = 'You receive this email because of your bespoke request. Reply to it to reach our team.';

async function mailReceived(r) {
	return send({
		to: r.email,
		subject: `Your bespoke request ${r.ref}`,
		heading: 'Your Vision Has Been Received.',
		body: paras(`Dear ${r.name},\n\nThank you for sharing your design with us. Our team will review your request and contact you to discuss the next steps.`) + `<p>Your reference: <strong>${esc(r.ref)}</strong></p>`,
		foot,
		replyTo: await teamAddress()
	});
}

async function mailTeam(r, images) {
	const to = await teamAddress();
	if (!to) return '';
	const d = r.design || {};
	const lines = [r.ref, r.occasion, (d.style || []).join(', '), `Budget: ${r.budget || 'not given'}`, `Event date: ${r.event_date ? date(r.event_date) : 'not given'}`, `${images} image${images === 1 ? '' : 's'}`];
	return send({
		to,
		subject: `New bespoke request ${r.ref}: ${r.occasion}`,
		heading: 'New bespoke request',
		body:
			`<p>${lines.filter(Boolean).map(esc).join('<br>')}</p><p>Contact details, measurements and images are kept in the atelier desk, not in this email.</p>` +
			button(abs(`/admin/bespoke/${r.id}`), 'Open the atelier desk')
	});
}

export const STATUS_COPY = {
	'Under Review': ['Your design is with our team', 'Our design team is reading through your request. We will contact you with questions or a first idea.'],
	'Consultation Required': ['Let us talk about your dress', 'We would like to discuss a few details with you before we prepare a proposal. Reply with a time that suits you, or tell us how you prefer to be reached.'],
	'Proposal Sent': ['Your proposal is ready', 'Your personal proposal has been sent. Take your time with it, and tell us what you would like to change.'],
	'Awaiting Customer Approval': ['Waiting for your approval', 'Everything is ready on our side. Reply to this email to approve the design and the price, or to ask for a change.'],
	Approved: ['Thank you for your approval', 'The design is settled. You will receive a secure payment link for the first payment. Work begins once it has arrived.'],
	'In Production': ['Your dress is being made', 'We have started. We will contact you about fittings and when it is ready.'],
	Completed: ['Your dress is ready', 'Your bespoke piece is finished. We will be in touch about its collection or delivery.'],
	Declined: ['About your bespoke request', 'We have looked at your request carefully, and we are not able to take it on. Thank you for sharing your idea with us.']
};

export async function setStatus(id, status, { email, message, author }) {
	if (!STATUSES.includes(status)) throw new FormError('Choose a status from the list.');
	const [prev] = await sql`select * from bespoke_requests where id = ${id}`;
	if (!prev) throw new FormError('This request no longer exists.');
	const closed = status === 'Completed' || status === 'Declined';
	const [r] = await sql`update bespoke_requests set status = ${status}, updated_at = now(),
		closed_at = ${closed ? sql`coalesce(closed_at, now())` : null} where id = ${id} returning *`;
	let detail = `${prev.status} to ${status}`;
	let mail = null;
	if (email) {
		const [title, txt] = STATUS_COPY[status] || [status, 'The status of your request has changed.'];
		mail = await send({ to: r.email, subject: `${title} (${r.ref})`, heading: title, body: paras(`Dear ${r.name},\n\n${message?.trim() || txt}`), foot, replyTo: await teamAddress() });
		detail += `. Customer email: ${mail}`;
	}
	await eventRow(id, 'status', detail, author);
	return { mail };
}

/** Save a quotation. stages: [{ label, amount (cents), due }]; they must add up to the total. */
export async function saveQuote(id, q, { email, author }) {
	const s = await settings();
	const total = Math.round(q.total);
	if (!(total > 0)) throw new FormError('Enter the total price.');
	const stages = (q.stages || []).map((x) => ({ label: String(x.label || '').trim().slice(0, 80) || 'Payment', amount: Math.round(x.amount), due: /^\d{4}-\d\d-\d\d$/.test(x.due || '') ? x.due : null }));
	if (!stages.length || stages.some((x) => !(x.amount > 0))) throw new FormError('Every payment needs an amount above zero.');
	if (stages.reduce((n, x) => n + x.amount, 0) !== total) throw new FormError('The payments must add up to the total.');
	const [old] = await sql`select quote, status from bespoke_requests where id = ${id}`;
	if (!old) throw new FormError('This request no longer exists.');
	const paid = await stagesPaid(id);
	if (paid.size) {
		const before = old.quote?.stages || [];
		for (const n of paid) if (!stages[n] || stages[n].amount !== before[n]?.amount) throw new FormError('A paid payment cannot be changed. Keep it as it is.');
	}
	const quote = { currency: old.quote?.currency || s.site.currency, total, summary: String(q.summary || '').slice(0, 4000), stages, updated_at: new Date().toISOString() };
	await sql`update bespoke_requests set quote = ${sql.json(quote)}, updated_at = now() where id = ${id}`;
	await eventRow(id, 'quote', `${money(total, quote.currency)} in ${stages.length} payment${stages.length === 1 ? '' : 's'}`, author);
	let mail = null;
	if (email) {
		const [r] = await sql`select * from bespoke_requests where id = ${id}`;
		const rows = stages.map((x) => [esc(x.label + (x.due ? `, due ${date(x.due)}` : '')), esc(money(x.amount, quote.currency))]);
		rows.push(['Total', esc(money(total, quote.currency)), true]);
		mail = await send({
			to: r.email,
			subject: `Your proposal (${r.ref})`,
			heading: 'Your personal proposal',
			body:
				paras(`Dear ${r.name},\n\n${quote.summary || 'Here is our proposal for your dress.'}`) +
				table(rows) +
				paras('Reply to this email to approve the design and price, or to ask for changes. Nothing is charged until you approve. You will then receive a secure payment link.'),
			foot,
			replyTo: await teamAddress()
		});
		if (mail === 'sent' && old.status !== 'Proposal Sent' && !['Approved', 'In Production', 'Completed'].includes(old.status)) {
			await sql`update bespoke_requests set status = 'Proposal Sent', updated_at = now() where id = ${id}`;
			await eventRow(id, 'status', `${old.status} to Proposal Sent. Customer email: ${mail}`, author);
		} else await eventRow(id, 'email', `Proposal email: ${mail}`, author);
	}
	return { mail };
}

/** Stage numbers that are paid. */
export async function stagesPaid(id) {
	const rows = await sql`select bespoke_stage from orders where bespoke_request_id = ${id} and status = 'completed'`;
	return new Set(rows.map((r) => r.bespoke_stage));
}

/** Create (or re-send) a payment link for one stage of the quotation. */
export async function sendPaymentLink(id, n, author) {
	if (!provider()) throw new FormError('Connect a payment provider before sending payment links.');
	const [r] = await sql`select * from bespoke_requests where id = ${id}`;
	if (!r) throw new FormError('This request no longer exists.');
	if (!['Approved', 'In Production', 'Completed'].includes(r.status)) throw new FormError('Payment links open once the request is Approved.');
	const stage = r.quote?.stages?.[n];
	if (!stage) throw new FormError('Save the quotation first.');
	if ((await stagesPaid(id)).has(n)) throw new FormError('This payment has already been made.');
	const [account] = await sql`select id from profiles where lower(email) = ${r.email.toLowerCase()} limit 1`;
	let [o] = await sql`select * from orders where bespoke_request_id = ${id} and bespoke_stage = ${n} and status = 'pending' and total = ${stage.amount}`;
	if (!o) {
		await sql`update orders set status = 'cancelled', updated_at = now() where bespoke_request_id = ${id} and bespoke_stage = ${n} and status = 'pending'`;
		[o] = await sql`insert into orders (kind, user_id, email, phone, currency, subtotal, total, bespoke_request_id, bespoke_stage, billing_address)
			values ('bespoke', ${account?.id || r.user_id || null}, ${r.email}, ${r.phone}, ${r.quote.currency}, ${stage.amount}, ${stage.amount}, ${id}, ${n}, ${sql.json({ name: r.name, country: r.country })})
			returning *`;
		await sql`insert into order_items (order_id, title, unit_price, quantity) values (${o.id}, ${`Bespoke dress ${r.ref}: ${stage.label}`}, ${stage.amount}, 1)`;
		await sql`insert into order_events (order_id, kind, detail) values (${o.id}, 'created', ${`Payment link for ${r.ref}`})`;
	}
	const link = abs(`/order/${o.number}?key=${o.access_key}`);
	const state = await send({
		to: r.email,
		subject: `${stage.label} for your bespoke dress (${r.ref})`,
		heading: 'Your secure payment link',
		body:
			paras(`Dear ${r.name},\n\nThis is the link for the ${stage.label.toLowerCase()} of ${money(stage.amount, r.quote.currency)}${stage.due ? `, due ${date(stage.due)}` : ''}. You pay on our payment provider's secure page.`) +
			button(link, 'Pay securely'),
		foot,
		replyTo: await teamAddress()
	});
	await eventRow(id, 'payment', `${stage.label}: payment link ${o.number}. Customer email: ${state}`, author);
	return { order: o, mail: state };
}

/** Called when a bespoke payment order is paid. */
export async function bespokePaid(o) {
	const [r] = await sql`select * from bespoke_requests where id = ${o.bespoke_request_id}`;
	if (!r) return;
	const stage = r.quote?.stages?.[o.bespoke_stage];
	await eventRow(r.id, 'payment', `${stage?.label || 'Payment'} paid: ${money(o.total, o.currency)}`);
	await send({
		to: r.email,
		subject: `Payment received (${r.ref})`,
		heading: 'Thank you, your payment has arrived',
		body: paras(`Dear ${r.name},\n\nWe have received ${money(o.total, o.currency)} for the ${(stage?.label || 'payment').toLowerCase()} of your bespoke dress.`),
		foot,
		replyTo: await teamAddress()
	});
	const to = await teamAddress();
	if (to) await send({ to, subject: `${r.ref}: ${stage?.label || 'payment'} paid`, heading: 'A bespoke payment has arrived', body: `<p>${esc(r.ref)}: ${esc(money(o.total, o.currency))}</p>` + button(abs(`/admin/bespoke/${r.id}`), 'Open the request') });
}

/** Delete a request with its images. */
export async function eraseRequest(id) {
	const imgs = await sql`select path from bespoke_images where request_id = ${id}`;
	if (imgs.length) await storage('bespoke').remove(imgs.map((i) => i.path));
	await sql`delete from bespoke_requests where id = ${id}`;
}

/** Closed requests older than the retention period are deleted with their images. */
export async function retention() {
	const s = await settings();
	const months = Math.max(1, Number(s.bespoke.retentionMonths) || 24);
	const old = await sql`select id from bespoke_requests where closed_at is not null and closed_at < now() - make_interval(months => ${months})`;
	for (const r of old) await eraseRequest(r.id);
	return old.length;
}
