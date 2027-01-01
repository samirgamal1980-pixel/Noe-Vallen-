import { normalizeDiscountCode } from '$lib/discounts.js';

export class DiscountError extends Error {}

export async function findDiscount(db, input, lock = false) {
	const code = normalizeDiscountCode(input);
	if (!code) throw new DiscountError('Enter a valid discount code.');
	const rows = lock
		? await db`select id, code, percent, active, max_uses, (expires_at is null or expires_at > now()) as unexpired from discount_codes where code = ${code} for update`
		: await db`select id, code, percent, active, max_uses, (expires_at is null or expires_at > now()) as unexpired from discount_codes where code = ${code}`;
	const discount = rows[0];
	if (!discount || !discount.active || !discount.unexpired) throw new DiscountError('This discount code is not available.');
	if (discount.max_uses !== null) {
		const [count] = await db`select count(*)::int as uses from orders where discount_code_id = ${discount.id}::uuid and status <> 'cancelled'`;
		if (count.uses >= discount.max_uses) throw new DiscountError('This discount code is not available.');
	}
	return discount;
}
