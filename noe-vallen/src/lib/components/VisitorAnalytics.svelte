<script>
	import { page } from '$app/state';
	import { consent } from '$lib/state.svelte.js';

	const excluded = /^\/(?:admin|account|auth|api|checkout|order)(?:\/|$)/;
	let lastPath = '';
	let wasEnabled = false;

	async function update(method) {
		try {
			const response = await fetch('/api/analytics/visit', {
				method,
				headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
				body: method === 'POST' ? '{}' : undefined,
				keepalive: true
			});
			if (!response.ok) console.error(`Visitor analytics request failed (${response.status}).`);
		} catch (error) {
			console.error('Visitor analytics request failed.', error);
		}
	}

	$effect(() => {
		const enabled = !!consent.choice?.analytics;
		const path = page.url.pathname;

		if (!enabled) {
			if (wasEnabled) void update('DELETE');
			wasEnabled = false;
			lastPath = '';
			return;
		}

		wasEnabled = true;
		if (excluded.test(path) || path === lastPath) return;
		lastPath = path;
		void update('POST');
	});
</script>
