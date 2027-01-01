export function bespokeAmount(value, currency) {
	let raw = String(value ?? '').trim();
	const symbol = new Intl.NumberFormat('en', {
		style: 'currency', currency, currencyDisplay: 'narrowSymbol'
	}).formatToParts(0).find((part) => part.type === 'currency')?.value;
	for (const marker of [symbol, currency]) {
		if (!marker) continue;
		if (raw.startsWith(marker)) raw = raw.slice(marker.length).trim();
		else if (raw.endsWith(marker)) raw = raw.slice(0, -marker.length).trim();
	}
	if (!/^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(raw)) return null;
	const amount = Math.round(Number(raw.replace(',', '.')) * 100);
	return Number.isSafeInteger(amount) && amount > 0 && amount <= 2147483647 ? amount : null;
}
