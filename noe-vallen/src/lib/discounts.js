export function normalizeDiscountCode(value) {
	const code = String(value ?? '').trim().toUpperCase();
	return /^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code) ? code : '';
}

export function discountAmount(subtotal, percent) {
	if (!Number.isSafeInteger(subtotal) || subtotal < 0 || !Number.isInteger(percent) || percent < 1 || percent > 99) {
		throw new RangeError('Invalid discount calculation.');
	}
	return Math.floor(subtotal * percent / 100);
}
