import { json } from '@sveltejs/kit';
import { cards } from '$lib/server/catalog.js';

const UUID = /^[0-9a-f-]{36}$/;
export async function GET({ url, setHeaders }) {
	const ids = (url.searchParams.get('ids') || '').split(',').filter((x) => UUID.test(x)).slice(0, 100);
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return json({ cards: await cards(ids) });
}
