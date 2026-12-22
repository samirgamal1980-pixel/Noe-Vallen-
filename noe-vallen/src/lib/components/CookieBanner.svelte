<script>
	import { consent, setConsent } from '$lib/state.svelte.js';
	let { text } = $props();
	const all = (y) => setConsent({ analytics: y, marketing: y, preferences: y });
</script>

{#if !consent.asked}
	<div class="cookie" role="region" aria-label="Cookies">
		<p>{text}</p>
		<div class="cookie__b">
			<button class="btn btn--line" type="button" onclick={() => all(false)}>Essential only</button>
			<button class="btn btn--line" type="button" onclick={() => all(true)}>Accept all</button>
			<a class="link" href="/cookie-settings">Choose for myself</a>
		</div>
	</div>
{/if}
