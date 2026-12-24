// Helpers for the admin pages.
import { forget } from './settings.js';
import { forgetSite } from './site.js';
import { forgetCounts, forgetColours } from './catalog.js';

export function refresh() {
	forget();
	forgetSite();
	forgetCounts();
	forgetColours();
}

const ALLOWED = new Set(['p', 'br', 'em', 'strong', 'b', 'i', 'u', 'ul', 'ol', 'li', 'a', 'h2', 'h3', 'h4', 'blockquote', 'hr', 'figure', 'figcaption', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
const okUrl = (u) => /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u.trim()) && !/^\/\//.test(u.trim());

/** Keep simple formatting and links; drop scripts, styles, event handlers and unknown tags. */
export function cleanHtml(html) {
	return String(html || '')
		.replace(/<(script|style|iframe|object|embed|template|noscript)[\s\S]*?<\/\1\s*>/gi, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (m, tag, attrs) => {
			const t = tag.toLowerCase();
			if (!ALLOWED.has(t)) return '';
			if (m.startsWith('</')) return `</${t}>`;
			let out = '';
			if (t === 'a') {
				const href = /href\s*=\s*"([^"]*)"|href\s*=\s*'([^']*)'/i.exec(attrs);
				const u = href ? href[1] ?? href[2] : '';
				if (u && okUrl(u)) out += ` href="${u.replace(/"/g, '&quot;')}"`;
				if (/target\s*=\s*["']?_blank/i.test(attrs)) out += ' target="_blank" rel="noopener"';
			}
			if (t === 'img') {
				const s = /src\s*=\s*"([^"]*)"/i.exec(attrs);
				const a = /alt\s*=\s*"([^"]*)"/i.exec(attrs);
				if (!s || !/^https:\/\//i.test(s[1])) return '';
				out += ` src="${s[1]}" alt="${(a?.[1] || '').replace(/"/g, '&quot;')}" loading="lazy"`;
			}
			return `<${t}${out}>`;
		})
		.trim();
}

export const str = (f, k, n = 500) => String(f.get(k) ?? '').trim().slice(0, n);
export const cents = (v) => {
	const n = parseFloat(String(v ?? '').replace(',', '.'));
	return Number.isFinite(n) ? Math.round(n * 100) : null;
};
export const strictCents = (v) => {
	const raw = String(v ?? '').trim();
	if (!/^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(raw)) return null;
	const amount = cents(raw);
	return Number.isSafeInteger(amount) && amount <= 2147483647 ? amount : null;
};
