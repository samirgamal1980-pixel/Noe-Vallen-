import { loadPage } from '$lib/server/pages.js';
import { demoPreview, previewPage } from '$lib/server/demo-preview.js';
import { preferredLanguage } from '$lib/languages.js';

export async function load({ params, locals, cookies }) {
	if (demoPreview()) {
		const d = previewPage(params.slug, preferredLanguage(cookies.get('nv_language')));
		if (d) return d;
	}
	return loadPage(params.slug, { user: await locals.user(), language: preferredLanguage(cookies.get('nv_language')) });
}
