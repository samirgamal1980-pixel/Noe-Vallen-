import { loadPage } from '$lib/server/pages.js';
import { demoPreview, previewPage } from '$lib/server/demo-preview.js';

export async function load({ locals }) {
	if (demoPreview()) {
		const d = previewPage('collections');
		if (d) return d;
	}
	return loadPage('collections', { user: await locals.user() });
}
