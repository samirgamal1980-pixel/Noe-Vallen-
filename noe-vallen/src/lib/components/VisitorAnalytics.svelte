<script>
	import { page } from '$app/state';
	import { consent } from '$lib/state.svelte.js';
	import { trafficSource } from '$lib/analytics.js';

	const excluded = /^\/(?:admin|account|auth|api|checkout|order)(?:\/|$)/;
	let lastPath = '';
	let wasEnabled = false;
	let wasMarketing = false;
	let pending = Promise.resolve();

	function update(method, payload) {
		const hasBody = payload !== undefined;
		pending = pending.then(async () => {
			try {
				const response = await fetch('/api/analytics/visit', {
					method,
					headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
					body: hasBody ? JSON.stringify(payload) : undefined,
					keepalive: true
				});
				if (!response.ok) console.error(`Visitor analytics request failed (${response.status}).`);
			} catch (error) {
				console.error('Visitor analytics request failed.', error);
			}
		});
		return pending;
	}

	$effect(() => {
		const enabled = !!consent.choice?.analytics;
		const marketing = !!consent.choice?.marketing;
		const path = page.url.pathname;

		if (!enabled) {
			if (wasEnabled) void update('DELETE');
			wasEnabled = false;
			wasMarketing = marketing;
			lastPath = '';
			return;
		}

		if (wasEnabled && wasMarketing && !marketing) void update('PATCH');
		wasEnabled = true;
		wasMarketing = marketing;
		if (excluded.test(path) && path !== '/checkout') {
			lastPath = '';
			return;
		}
		if (path === lastPath) return;
		lastPath = path;
		void update('POST', { path, source: trafficSource(document.referrer, location.origin, page.url.searchParams.get('utm_medium') || '') });
	});
</script>
