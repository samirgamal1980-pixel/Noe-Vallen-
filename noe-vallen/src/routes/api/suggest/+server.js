import { json } from '@sveltejs/kit';
import { suggest } from '$lib/server/catalog.js';

export async function GET({ url, setHeaders }) {
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return json((await suggest(url.searchParams.get('q'))) || { q: '', products: [], cats: [], posts: [] });
}
