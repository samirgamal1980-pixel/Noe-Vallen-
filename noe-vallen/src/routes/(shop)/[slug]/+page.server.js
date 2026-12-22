import { loadPage } from '$lib/server/pages.js';
import { demoPreview, previewPage } from '$lib/server/demo-preview.js';

export async function load({ params, locals }) {
	if (demoPreview()) {
		const d = previewPage(params.slug);
		if (d) return d;
	}
	return loadPage(params.slug, { user: await locals.user() });
}
