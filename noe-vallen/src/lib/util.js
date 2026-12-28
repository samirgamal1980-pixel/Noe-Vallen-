// Small helpers shared by the server and the browser.
import { convertMinor, currencySymbol } from './currency.js';

export const slugify = (s) =>
	String(s || '')
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);

export const esc = (s) =>
	String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());

/** "€390" for whole amounts, "€390.50" otherwise. Amounts are in cents. */
export function money(cents, currency = 'USD', locale = 'en-IE', currencyDisplay = 'symbol', symbolLanguage = locale) {
	const n = (Number(cents) || 0) / 100;
	const whole = Math.abs(n - Math.round(n)) < 0.005;
	try {
		const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
		if (currencyDisplay === 'narrowSymbol') {
			return formatter.formatToParts(n).map((part) => part.type === 'currency' ? currencySymbol(currency, symbolLanguage) : part.value).join('');
		}
		return formatter.format(n);
	} catch {
		return `${currency} ${n.toFixed(whole ? 0 : 2)}`;
	}
}

export function moneyIn(cents, from, to, locale = 'en-IE', rates = {}, currencyDisplay = 'symbol', symbolLanguage = locale) {
	return money(convertMinor(cents, from, to, rates), to, locale, currencyDisplay, symbolLanguage);
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Plain paragraphs from text with blank lines between them. */
export const paras = (text) =>
	String(text || '')
		.trim()
		.split(/\n{2,}/)
		.filter(Boolean)
		.map((p) => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>')
		.join('');

export function countryName(code, locale = 'en') {
	try {
		return new Intl.DisplayNames([locale], { type: 'region' }).of(code) || code;
	} catch {
		return code;
	}
}

export const date = (d, o = { day: 'numeric', month: 'long', year: 'numeric' }) => (d ? new Intl.DateTimeFormat('en-GB', o).format(new Date(d)) : '');
