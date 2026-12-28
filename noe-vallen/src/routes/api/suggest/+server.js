import { json } from '@sveltejs/kit';
import { suggest } from '$lib/server/catalog.js';
import { preferredLanguage } from '$lib/languages.js';

export async function GET({ url, cookies, setHeaders }) {
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return json((await suggest(url.searchParams.get('q'), preferredLanguage(cookies.get('nv_language')))) || { q: '', products: [], cats: [], posts: [] });
}
