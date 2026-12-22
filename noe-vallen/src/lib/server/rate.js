// Small in-memory rate limiter for public forms (one Node process, as on Hostinger web apps).
import crypto from 'node:crypto';

const hits = new Map();
const SALT = crypto.randomBytes(16).toString('hex');

/** True if this address has room for one more attempt of this kind. */
export function allow(event, kind, max, minutes) {
	let ip = 'local';
	try {
		ip = event.getClientAddress();
	} catch {}
	const key = kind + ':' + crypto.createHmac('sha256', SALT).update(ip).digest('hex').slice(0, 24);
	const now = Date.now();
	const list = (hits.get(key) || []).filter((t) => now - t < minutes * 60000);
	if (list.length >= max) {
		hits.set(key, list);
		return false;
	}
	list.push(now);
	hits.set(key, list);
	if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 3600000)) hits.delete(k);
	return true;
}

export const TOO_MANY = 'Too many attempts. Wait a few minutes and try again.';
