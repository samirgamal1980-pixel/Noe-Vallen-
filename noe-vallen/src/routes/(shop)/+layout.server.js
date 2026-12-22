import { site } from '$lib/server/site.js';
import { bagView } from '$lib/server/bag.js';

export async function load({ locals, cookies, depends }) {
	depends('app:bag');
	const [s, user, bag] = await Promise.all([site(), locals.user(), bagView(cookies)]);
	return { site: s, user, bag };
}
