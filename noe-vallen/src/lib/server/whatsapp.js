import { env } from '$env/dynamic/private';
import { countryName, money } from '$lib/util.js';

export function whatsappNumber() {
	const raw = String(env.WHATSAPP_NUMBER || '').trim();
	if (!/^\+?[\d\s()-]+$/.test(raw)) return '';
	const digits = raw.replace(/\D/g, '');
	return /^[1-9]\d{7,14}$/.test(digits) ? digits : '';
}

export function whatsappOrderUrl(order, lines) {
	const number = whatsappNumber();
	if (!number) return null;
	const address = order.shipping_address || {};
	const paymentMethod = address.country === 'EG' ? 'InstaPay' : 'bank transfer';
	const deliveryAddress = [
		address.name,
		address.line1,
		address.line2,
		[address.postcode, address.city].filter(Boolean).join(' '),
		address.region,
		countryName(address.country)
	].filter(Boolean).join(', ');
	const items = lines.map((line) =>
		`- ${[line.title, line.colour, line.size].filter(Boolean).join(', ')} × ${line.quantity}: ${money(line.unit * line.quantity, order.currency)}`
	);
	const message = [
		`Hello, I would like to check out order #${order.number} with NOE VALLEN using ${paymentMethod}.`,
		`Name: ${address.name || ''}`,
		`Email: ${order.email}`,
		order.phone ? `Phone: ${order.phone}` : '',
		`Delivery address: ${deliveryAddress}`,
		'Items:',
		...items,
		order.discount_amount ? `Discount (${order.discount_code}): -${money(order.discount_amount, order.currency)}` : '',
		`Delivery: ${order.shipping_method || 'Delivery'} — ${money(order.shipping, order.currency)}`,
		`Total: ${money(order.total, order.currency)}`,
		order.note ? `Order note: ${order.note}` : '',
		`Please reply with the ${paymentMethod} payment instructions.`
	].filter(Boolean).join('\n');
	return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
