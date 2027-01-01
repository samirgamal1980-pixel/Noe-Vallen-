import { createServerClient } from '@supabase/ssr';
import { env as pub } from '$env/dynamic/public';
import { error, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { startJobs } from '$lib/server/jobs.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';
import { INTERNATIONAL_REGION, regionChoice } from '$lib/regions.js';
import { isHiddenPath } from '$lib/server/storefront-visibility.js';

startJobs();

const hasAuthCookie = (cookies) => cookies.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'));

const FORM = /^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)/i;

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	// Refuse form posts from other sites (SvelteKit's own check, minus the webhooks).
	const { request, url } = event;
	if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && FORM.test(request.headers.get('content-type') || '') && request.headers.get('origin') !== url.origin && !url.pathname.startsWith('/api/webhooks/')) {
		return new Response('Cross-site form submissions are not allowed', { status: 403 });
	}

	const savedRegion = event.cookies.get('nv_region');
	if (savedRegion && savedRegion !== INTERNATIONAL_REGION && regionChoice(savedRegion)?.countryCode === INTERNATIONAL_REGION
		&& !url.pathname.startsWith('/admin') && !url.pathname.startsWith('/auth')
		&& url.pathname !== '/api/region' && !url.pathname.startsWith('/api/webhooks/')) {
		const options = { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 * 24 * 365 };
		event.cookies.set('nv_region', INTERNATIONAL_REGION, options);
		event.cookies.set('nv_currency', 'USD', options);
		event.cookies.set('nv_language', 'en', { ...options, httpOnly: false });
	}

	// The visitor's own Supabase session, kept in cookies.
	const supabaseUrl = pub.PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
	const supabaseKey = pub.PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'local-preview-placeholder';
	event.locals.supabase = createServerClient(supabaseUrl, supabaseKey, {
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (list) => list.forEach(({ name, value, options }) => event.cookies.set(name, value, { ...options, path: '/' }))
		}
	});

	let who;
	/** The signed-in customer or team member, checked with Supabase Auth; null for visitors. */
	event.locals.user = () =>
		(who ??= (async () => {
			if (!hasAuthCookie(event.cookies)) return null;
			const { data, error } = await event.locals.supabase.auth.getUser();
			if (error || !data.user) return null;
			const [p] = await sql`select full_name, role, phone from profiles where id = ${data.user.id}`;
			return { id: data.user.id, email: data.user.email, name: p?.full_name || '', phone: p?.phone || '', role: p?.role || 'customer' };
		})());

	if (event.url.pathname.startsWith('/admin')) {
		const u = await event.locals.user();
		if (!u) redirect(303, '/account/login?next=' + encodeURIComponent(event.url.pathname + event.url.search));
		if (!canAccessAdminPath(u.role, event.url.pathname)) error(403, 'Your team role does not have access to this admin area.');
	}
	if (event.route.id?.startsWith('/(shop)') && await isHiddenPath(url.pathname)) error(404, 'Page not found');

	const response = await resolve(event, {
		filterSerializedResponseHeaders: (name) => name === 'content-range' || name === 'x-supabase-api-version'
	});
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	if (event.url.pathname === '/checkout-reminders/unsubscribe') response.headers.set('Referrer-Policy', 'no-referrer');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	if (event.url.pathname.startsWith('/admin') || event.url.pathname.startsWith('/account') || event.url.pathname.startsWith('/checkout')) {
		response.headers.set('Cache-Control', 'private, no-store');
	}
	return response;
}

/** @type {import('@sveltejs/kit').HandleServerError} */
export function handleError({ error, event, status }) {
	if (status !== 404) console.error(event.url.pathname, error);
	return { message: status === 404 ? 'Page not found' : 'Something went wrong' };
}
