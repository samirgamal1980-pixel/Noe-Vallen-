import { convertMinor } from './currency.js';

export function convertedSalesTotal(sales, currency, rates) {
	return sales.reduce((sum, sale) => {
		const amount = Number(sale.total);
		const converted = convertMinor(amount, sale.currency, currency, rates);
		const total = sum + converted;
		if (!Number.isSafeInteger(converted) || !Number.isSafeInteger(total)) {
			throw new RangeError('The converted sales total is too large to display.');
		}
		return total;
	}, 0);
}
