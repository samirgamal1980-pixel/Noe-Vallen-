import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
export default {
	compilerOptions: {
		// SvelteKit 2's use:enhance and its own generated files use syntax that Svelte 5.6x marks
		// as deprecated; it still works. Remove this filter when moving to SvelteKit 3.
		warningFilter: (w) => !['action_deprecated', 'const_tag_deprecated'].includes(w.code)
	},
	kit: {
		adapter: adapter({ out: 'build', precompress: true }),
		// Cross-site form posts are refused in hooks.server.js instead, so that payment
		// providers can still reach /api/webhooks (their calls carry no Origin header).
		// SvelteKit 2 prints a notice that this option is deprecated; it works until SvelteKit 3.
		csrf: { checkOrigin: false },
		// Security headers for every page. Script hashes are added automatically.
		csp: {
			mode: 'auto',
			directives: {
				'default-src': ['self'],
				'script-src': ['self'],
				'style-src': ['self', 'unsafe-inline'],
				// https: covers your Supabase project; the localhost entries cover a local Supabase (supabase start)
				'img-src': ['self', 'data:', 'blob:', 'https:', 'http://127.0.0.1:54321', 'http://localhost:54321'],
				'media-src': ['self', 'https:'],
				'font-src': ['self'],
				'connect-src': ['self'],
				'frame-ancestors': ['none'],
				'base-uri': ['self'],
				'object-src': ['none'],
				// Checkout hands over to the payment provider's own page.
				'form-action': ['self', 'https:']
			}
		}
	}
};
