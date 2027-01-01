import { json, error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { findDiscount, DiscountError } from '$lib/server/discounts.js';
import { allow, TOO_MANY } from '$lib/server/rate.js';

export async function POST(event) {
	const { request, url } = event;
	if (request.headers.get('origin') !== url.origin) error(403, 'Discount requests must come from this website.');
	if (!allow(event, 'discount', 15, 30)) return json({ message: TOO_MANY }, { status: 429 });
	const form = await request.formData();
	try {
		const discount = await findDiscount(sql, form.get('code'));
		return json({ code: discount.code, percent: discount.percent });
	} catch (cause) {
		if (cause instanceof DiscountError) return json({ message: cause.message }, { status: 422 });
		throw cause;
	}
}
