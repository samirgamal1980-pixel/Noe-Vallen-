const hostMatches = (host, domain) => host === domain || host.endsWith(`.${domain}`);

export function trafficSource(referrer, siteOrigin, medium = '') {
	if (medium.toLowerCase() === 'email') return 'email';
	if (!referrer) return 'direct';
	let url;
	try {
		url = new URL(referrer);
	} catch {
		return 'direct';
	}
	if (url.origin === siteOrigin) return 'direct';
	const host = url.hostname.toLowerCase();
	if (['google.com', 'google.co.uk', 'google.de', 'google.fr', 'google.com.eg', 'bing.com', 'yahoo.com', 'duckduckgo.com', 'ecosia.org'].some((d) => hostMatches(host, d))) return 'search';
	if (['facebook.com', 'instagram.com', 'tiktok.com', 'pinterest.com', 'youtube.com', 'linkedin.com', 'x.com', 't.co'].some((d) => hostMatches(host, d))) return 'social';
	return 'referral';
}
