import { confirm } from '$lib/server/forms.js';
export async function load({ url }) {
	const r = await confirm(url.searchParams.get('token'));
	return { ok: !!r, token: r?.token || '', seo: { title: 'Newsletter', noindex: true } };
}
