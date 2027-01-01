// Browser-side state: open panels, the toast, the wishlist and recently viewed pieces.
// Only changed in the browser, so pages rendered on the server always start from the defaults.
import { invalidate } from '$app/navigation';

export const ui = $state({ bag: false, search: false, menu: false, filters: false, sizeGuide: false, zoom: null, toast: '', toastOn: false });

let timer;
export function toast(msg) {
	ui.toast = msg;
	ui.toastOn = true;
	clearTimeout(timer);
	timer = setTimeout(() => (ui.toastOn = false), 2600);
}

export function openPanel(name) {
	for (const k of ['bag', 'search', 'menu', 'filters', 'sizeGuide']) ui[k] = k === name;
}

const read = (k, d) => {
	try {
		return JSON.parse(localStorage.getItem('nv:' + k)) ?? d;
	} catch {
		return d;
	}
};
const write = (k, v) => {
	try {
		localStorage.setItem('nv:' + k, JSON.stringify(v));
	} catch {}
};
const UUID = /^[0-9a-f-]{36}$/;

/* ---------- wishlist: product ids in this browser, and in the account when signed in */
export const wish = $state({ ids: [], ready: false, synced: false });

export function wishLoad(signedIn) {
	wish.ids = read('wish', []).filter((x) => UUID.test(x));
	wish.ready = true;
	wish.synced = !!signedIn;
	if (signedIn) pullWish();
}
async function pullWish() {
	try {
		const r = await fetch('/api/wishlist');
		if (!r.ok) return;
		const { ids } = await r.json();
		let first = true;
		try {
			first = !sessionStorage.getItem('nv:wish-merged');
			sessionStorage.setItem('nv:wish-merged', '1');
		} catch {}
		wish.ids = first ? [...new Set([...wish.ids, ...ids])].slice(0, 100) : ids;
		write('wish', wish.ids);
		if (first) pushWish();
	} catch {}
}
function pushWish() {
	if (!wish.synced) return;
	fetch('/api/wishlist', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: wish.ids }) }).catch(() => {});
}
export const hasWish = (id) => wish.ids.includes(id);
export function toggleWish(id) {
	const on = !wish.ids.includes(id);
	wish.ids = on ? [id, ...wish.ids].slice(0, 100) : wish.ids.filter((x) => x !== id);
	write('wish', wish.ids);
	pushWish();
	toast(on ? 'Saved to your wishlist' : 'Removed from your wishlist');
	return on;
}
export function dropWish(id) {
	wish.ids = wish.ids.filter((x) => x !== id);
	write('wish', wish.ids);
	pushWish();
}

/* ---------- recently viewed */
export const seen = {
	list: () => read('seen', []).filter((x) => UUID.test(x)),
	add(id) {
		write('seen', [id, ...seen.list().filter((x) => x !== id)].slice(0, 12));
	}
};

/** Product cards for ids, from the server. */
export async function fetchCards(ids) {
	if (!ids.length) return [];
	try {
		const r = await fetch('/api/cards?ids=' + ids.join(','));
		return r.ok ? (await r.json()).cards : [];
	} catch {
		return [];
	}
}

/* ---------- bag */
export async function bagCall(body) {
	const r = await fetch('/api/bag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
	const j = await r.json().catch(() => ({}));
	await invalidate('app:bag');
	if (!r.ok || j.error) throw new Error(j.error || 'Something went wrong. Try again.');
	return j;
}
export async function addToBag(id, qty = 1) {
	await bagCall({ op: 'add', id, qty });
	openPanel('bag');
}

/* ---------- cookies: stored in this browser; other scripts can listen for the "nv:consent" event */
export const consent = $state({ asked: true, choice: null, previous: null, error: '' });
function writeConsentCookie(c) {
	if (typeof document === 'undefined') return;
	const value = `a${Number(!!c.analytics)}m${Number(!!c.marketing)}v2`;
	const secure = location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `nv_consent=${value}; Path=/; Max-Age=${60 * 60 * 24 * 400}; SameSite=Lax${secure}`;
}
export function consentLoad() {
	const saved = read('consent', null);
	consent.previous = saved?.version === 2 ? null : saved;
	consent.choice = saved?.version === 2 ? saved : saved && !saved.analytics ? { ...saved, version: 2 } : null;
	consent.asked = !!consent.choice;
	if (consent.choice) {
		write('consent', consent.choice);
		writeConsentCookie(consent.choice);
	}
}
export function setConsent(c) {
	consent.error = '';
	consent.choice = { ...c, version: 2, at: Date.now() };
	consent.previous = null;
	consent.asked = true;
	write('consent', consent.choice);
	writeConsentCookie(consent.choice);
	document.dispatchEvent(new CustomEvent('nv:consent', { detail: c }));
	if (!c.analytics || !c.marketing) fetch('/api/analytics/visit', { method: c.analytics ? 'PATCH' : 'DELETE', keepalive: true }).then((response) => {
		if (!response.ok) throw new Error(`Analytics cleanup failed (${response.status}).`);
	}).catch((error) => {
		console.error('Analytics cleanup failed.', error);
		consent.error = c.analytics
			? 'Your choices are saved, but we could not clear earlier IP addresses. Please save your choices again.'
			: 'Your analytics choice is saved, but we could not delete earlier analytics. Please save your choices again.';
		toast(consent.error);
	});
}
