import { loadPage } from '$lib/server/pages.js';

export async function load({ locals }) {
	return loadPage('collections', { user: await locals.user() });
}
