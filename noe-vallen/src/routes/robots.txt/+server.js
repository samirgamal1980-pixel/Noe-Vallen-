import { abs } from '$lib/server/mail.js';

export function GET() {
	return new Response(`User-agent: *\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nDisallow: /order/\nDisallow: /api/\nDisallow: /bag\nDisallow: /search\n\nSitemap: ${abs('/sitemap.xml')}\n`, { headers: { 'content-type': 'text/plain' } });
}
