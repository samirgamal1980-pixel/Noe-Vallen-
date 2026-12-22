import { unsubscribe } from '$lib/server/forms.js';
export async function load({ url }) {
	const r = await unsubscribe(url.searchParams.get('token'));
	return { ok: !!r, seo: { title: 'Unsubscribe', noindex: true } };
}
