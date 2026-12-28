import { loadPage } from '$lib/server/pages.js';
import { demoPreview, previewPage } from '$lib/server/demo-preview.js';
import { preferredLanguage } from '$lib/languages.js';

export async function load({ locals, cookies }) {
	if (demoPreview()) {
		const d = previewPage('collections', preferredLanguage(cookies.get('nv_language')));
		if (d) return d;
	}
	return loadPage('collections', { user: await locals.user(), language: preferredLanguage(cookies.get('nv_language')) });
}
