import { redirect } from '@sveltejs/kit';

export async function load({ locals, url }) {
	const user = await locals.user();
	if (!user) redirect(303, '/account/login?next=' + encodeURIComponent(url.pathname));
	return { me: user, seo: { title: 'Your account', noindex: true } };
}
