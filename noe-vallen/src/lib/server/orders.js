// Orders: created at checkout (or from the atelier desk), paid on the provider's page,
// confirmed by the provider's webhook or when the customer returns.
import { sql } from './db.js';
import { settings } from './settings.js';
import { send, abs, table, teamAddress, button } from './mail.js';
import { paymentStatus } from './payments.js';
import { bespokePaid } from './bespoke.js';
import { esc, money, countryName } from '$lib/util.js';

/** Delivery choices for a country and an order subtotal. */
export async function shippingRates(country, subtotal) {
	const s = await settings();
	if (country && !s.shipping.countries.includes(country)) return [];
	return s.shipping.rates
		.filter((r) => !r.countries?.length || r.countries.includes(country))
		.map((r) => ({ id: r.id, name: r.name, note: r.note || '', price: r.free_over != null && subtotal >= r.free_over ? 0 : r.price }));
}

export const event = (orderId, kind, detail = '') => sql`insert into order_events (order_id, kind, detail) values (${orderId}, ${kind}, ${detail})`;

/** Create a pending shop order from the bag. Throws Error with a message for the customer. */
export async function createShopOrder({ bag, f, user }) {
	if (!bag.lines.length) throw new Error('Your bag is empty.');
	const bad = bag.lines.find((l) => l.problem);
	if (bad) throw new Error(`${bad.title}: ${bad.problem} Change it in your bag, then check out again.`);
	const rates = await shippingRates(f.country, bag.subtotal);
	const rate = rates.find((r) => r.id === f.shipping);
	if (!rate) throw new Error('Choose a delivery method.');
	const s = await settings();
	const address = { name: f.name, line1: f.line1, line2: f.line2, postcode: f.postcode, city: f.city, region: f.region, country: f.country };
	return sql.begin(async (tx) => {
		// stock is checked again inside the transaction, with the rows locked
		const vs = await tx`select v.id, v.stock, coalesce(v.cost_price, p.cost_price) as cost_price from variants v join products p on p.id = v.product_id where v.id = any(${bag.lines.map((l) => l.key)}) for update of v`;
		for (const l of bag.lines) {
			const v = vs.find((x) => x.id === l.key);
			if (!v || v.stock < l.qty) throw new Error(`${l.title}${l.size ? ', ' + l.size : ''} is no longer available in that quantity. Change it in your bag, then check out again.`);
		}
		const [o] = await tx`insert into orders (kind, user_id, email, phone, currency, subtotal, shipping, total, shipping_method, shipping_address, billing_address, note)
			values ('shop', ${user?.id || null}, ${f.email.toLowerCase()}, ${f.phone || null}, ${s.site.currency}, ${bag.subtotal}, ${rate.price}, ${bag.subtotal + rate.price},
				${rate.name}, ${tx.json(address)}, ${tx.json(f.billing || address)}, ${f.note || null}) returning *`;
		for (const l of bag.lines) {
			const variant = vs.find((v) => v.id === l.key);
			await tx`insert into order_items (order_id, product_id, variant_id, title, colour, size, sku, image, unit_price, unit_cost_snapshot, quantity)
				values (${o.id}, ${l.product_id}, ${l.key}, ${l.title}, ${l.colour || null}, ${l.size || null}, ${l.sku || null}, ${l.image?.path ? l.image.path : null}, ${l.unit}, ${variant.cost_price}, ${l.qty})`;
		}
		await tx`insert into order_events (order_id, kind, detail) values (${o.id}, 'created', 'Order placed, waiting for payment')`;
		return o;
	});
}

export const lineTitle = (i) => [i.title, i.colour, i.size].filter(Boolean).join(', ');

export async function orderItems(id) {
	return sql`select * from order_items where order_id = ${id} order by title`;
}

/** Ask the provider about the latest payment of an order and act on the answer. */
export async function syncOrder(order) {
	if (order.status !== 'pending' || !order.payment_id) return order;
	const st = await paymentStatus(order.payment_id).catch(() => null);
	if (st?.status === 'paid' && st.order_id === order.id) {
		await markPaid(order.id, st);
		const [o] = await sql`select * from orders where id = ${order.id}`;
		return o;
	}
	return order;
}

/** A payment has arrived. Safe to call more than once: the second call changes nothing. */
export async function markPaid(orderId, st) {
	const [o] = await sql`select * from orders where id = ${orderId}`;
	if (!o) return;
	if (st.amount !== o.total || String(st.currency).toUpperCase() !== o.currency) {
		await event(o.id, 'payment', `A payment of ${money(st.amount, st.currency || o.currency)} did not match the order total. Check it with the payment provider.`);
		return;
	}
	const next = o.kind === 'bespoke' ? 'completed' : 'paid';
	const [u] = await sql`update orders set status = ${next}, paid_at = now(), updated_at = now() where id = ${o.id} and status in ('pending', 'failed') returning *`;
	if (!u) return;
	await finishPayment(u, `Paid: ${money(o.total, o.currency)}`);
}

/** Record an owner-confirmed WhatsApp payment for a pending shop order. */
export async function markWhatsAppPaid(orderId, actor) {
	const [o] = await sql`update orders set status = 'paid', paid_at = now(), updated_at = now()
		where id = ${orderId} and kind = 'shop' and payment_provider = 'whatsapp' and status = 'pending' returning *`;
	if (!o) return false;
	await finishPayment(o, `WhatsApp payment confirmed manually. By ${actor}`);
	return true;
}

async function finishPayment(o, detail) {
	await event(o.id, 'paid', detail);
	if (o.kind === 'shop') {
		await sql`select nv_take_stock(${o.id})`;
		await mailConfirmation(o);
		await mailTeamOrder(o);
	} else {
		await bespokePaid(o);
	}
}

const addressHtml = (a) =>
	a ? [a.name, a.line1, a.line2, [a.postcode, a.city].filter(Boolean).join(' '), a.region, countryName(a.country)].filter(Boolean).map(esc).join('<br>') : '';

async function orderTable(o) {
	const items = await orderItems(o.id);
	const rows = items.map((i) => [esc(lineTitle(i)) + (i.quantity > 1 ? ` × ${i.quantity}` : ''), esc(money(i.unit_price * i.quantity, o.currency))]);
	if (o.kind === 'shop') {
		rows.push(['Subtotal', esc(money(o.subtotal, o.currency))]);
		rows.push([esc(o.shipping_method || 'Delivery'), o.shipping ? esc(money(o.shipping, o.currency)) : 'Free']);
	}
	rows.push(['Total', esc(money(o.total, o.currency)), true]);
	return table(rows);
}

export async function mailConfirmation(o) {
	const body =
		`<p>Thank you for your order. We are preparing it now and will email you again when it ships.</p>` +
		(await orderTable(o)) +
		`<p><b>Delivery address</b><br>${addressHtml(o.shipping_address)}</p>` +
		button(abs(`/order/${o.number}?key=${o.access_key}`), 'View your order');
	return send({ to: o.email, subject: `Your order ${o.number}`, heading: 'Thank you for your order', body, replyTo: await teamAddress() });
}

async function mailTeamOrder(o) {
	const to = await teamAddress();
	if (!to) return;
	const body = (await orderTable(o)) + `<p>${esc(o.email)}</p>` + button(abs(`/admin/orders/${o.id}`), 'Open the order');
	return send({ to, subject: `New order ${o.number}`, heading: `New order ${o.number}`, body, replyTo: o.email });
}

export async function mailShipped(o) {
	const body =
		`<p>Your order ${o.number} is on its way.</p>` +
		(o.tracking ? `<p>Tracking: <b>${esc(o.tracking)}</b></p>` : '') +
		`<p><b>Delivery address</b><br>${addressHtml(o.shipping_address)}</p>` +
		button(abs(`/order/${o.number}?key=${o.access_key}`), 'View your order');
	return send({ to: o.email, subject: `Your order ${o.number} has shipped`, heading: 'Your order is on its way', body, replyTo: await teamAddress() });
}

export { addressHtml };
