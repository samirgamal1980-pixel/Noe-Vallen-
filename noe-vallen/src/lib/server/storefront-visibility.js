import { env } from '$env/dynamic/private';
import { sql } from './db.js';

export const visibilityEnabled = () => env.STOREFRONT_VISIBILITY_ENABLED === 'true';
export const visibleProduct = (client = sql) => visibilityEnabled()
	? client`not exists (select 1 from storefront_hidden_products hidden where hidden.id = p.id)`
	: client`true`;
export const visibleCategory = (client = sql) => visibilityEnabled()
	? client`not exists (select 1 from storefront_hidden_categories hidden where hidden.id = c.id)`
	: client`true`;
export const visiblePage = (client = sql) => visibilityEnabled()
	? client`not exists (select 1 from storefront_hidden_pages hidden where hidden.id = p.id)`
	: client`true`;
export const visiblePost = (client = sql) => visibilityEnabled()
	? client`not exists (select 1 from storefront_visibility_rules r where '/journal' = any(r.paths) or ('/journal/' || p.slug) = any(r.paths))
		and not exists (select 1 from storefront_hidden_pages hidden where hidden.slug = 'journal')`
	: client`true`;

const protectedPath = /^\/(?:admin|api|auth|account|bag|checkout|checkout-reminders|forms|newsletter|order|privacy-policy|terms-conditions)(?:\/|$)/;

export function visibilityPath(value) {
	if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
	const url = new URL(value, 'https://store.invalid');
	if (url.origin !== 'https://store.invalid' || url.pathname === '/' || protectedPath.test(url.pathname)) return null;
	return url.pathname.replace(/\/+$/, '');
}

export async function hiddenPaths(values) {
	if (!visibilityEnabled()) return new Set();
	const paths = [...new Set(values.map(visibilityPath).filter(Boolean))];
	if (!paths.length) return new Set();
	const rows = await sql`select path from unnest(${paths}::text[]) as candidates(path) where
		exists (select 1 from storefront_visibility_rules where path = any(paths))
		or exists (select 1 from storefront_hidden_pages where '/' || slug = path)
		or exists (select 1 from storefront_hidden_categories h join categories c on c.id = h.id where '/collections/' || c.slug = path)
		or exists (select 1 from storefront_hidden_products h join products p on p.id = h.id where '/products/' || p.slug = path)
		or (path like '/journal/%' and (
			exists (select 1 from storefront_visibility_rules where '/journal' = any(paths))
			or exists (select 1 from storefront_hidden_pages where slug = 'journal')
		))`;
	return new Set(rows.map((row) => row.path));
}

export async function isHiddenPath(path) {
	if (!visibilityEnabled()) return false;
	const normalized = visibilityPath(path);
	return normalized ? (await hiddenPaths([normalized])).has(normalized) : false;
}
