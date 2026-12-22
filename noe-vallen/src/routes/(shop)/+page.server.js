import { isHttpError } from '@sveltejs/kit';
import { loadPage } from '$lib/server/pages.js';
import { site } from '$lib/server/site.js';
import { demoPreview, previewPage } from '$lib/server/demo-preview.js';

export async function load({ locals }) {
	const s = await site();
	if (demoPreview()) {
		const d = previewPage('home');
		if (d) return { ...d, seo: { ...d.seo, title: s.wordmark }, home: true };
	}
	try {
		const d = await loadPage('home', { user: await locals.user() });
		return { ...d, seo: { ...d.seo, title: d.seo.title === 'Home' ? s.wordmark : d.seo.title }, home: true };
	} catch (e) {
		if (!isHttpError(e) || e.status !== 404) throw e;
		// no home page yet: a quiet placeholder instead of an error
		return {
			page: { title: s.wordmark, template: 'plain', body: '<p>The shop is being prepared. Come back soon.</p><p>Shop owner: make a page with the address <em>home</em> in the admin, or import the demo content.</p>' },
			sections: [],
			h1: false,
			overlay: null,
			home: true,
			seo: { title: s.wordmark, description: '' }
		};
	}
}
