import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Reader } from 'maxmind';
import { env } from '$env/dynamic/private';

const COOKIE = 'nv_analytics_visitor';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let countryReader;

export function analyticsAllowed(cookies) {
	return /^a1m[01]v2$/.test(cookies.get('nv_consent') || '');
}

export function currentVisitor(cookies) {
	const id = cookies.get(COOKIE);
	return UUID.test(id || '') ? id : null;
}

export function visitorId(cookies, url) {
	const id = currentVisitor(cookies) || randomUUID();
	cookies.set(COOKIE, id, {
		path: '/', httpOnly: true, secure: url.protocol === 'https:', sameSite: 'lax', maxAge: 60 * 60 * 24 * 400
	});
	return id;
}

export function visitorCountry(getClientAddress) {
	if (env.NODE_ENV === 'production' && (!env.ADDRESS_HEADER || !/^[1-9]\d*$/.test(env.XFF_DEPTH || ''))) return null;
	try {
		const ip = getClientAddress();
		if (!isIP(ip)) return null;
		if (!countryReader) countryReader = new Reader(gunzipSync(readFileSync('data/dbip-country-lite.mmdb.gz')));
		const code = countryReader.get(ip)?.country?.iso_code;
		return /^[A-Z]{2}$/.test(code || '') ? code : null;
	} catch (error) {
		console.error('[analytics country lookup]', error.message);
		return null;
	}
}
