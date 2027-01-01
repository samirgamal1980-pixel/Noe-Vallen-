<script>
	import { onMount } from 'svelte';
	import { consent, consentLoad, setConsent } from '$lib/state.svelte.js';
	let c = $state({ preferences: false, analytics: false, marketing: false });
	let saved = $state('');
	onMount(() => {
		consentLoad();
		const previous = consent.choice || consent.previous;
		if (previous) c = { preferences: !!previous.preferences, analytics: false, marketing: false };
		if (consent.choice) c = { preferences: !!consent.choice.preferences, analytics: !!consent.choice.analytics, marketing: !!consent.choice.marketing };
	});
</script>

<div style="display:grid;gap:8px;max-width:640px;margin-block-start:24px">
	<label class="check"><input type="checkbox" checked disabled /><span><b style="font-weight:550">Essential</b><br />Keep your bag, your sign-in and checkout working. Always on.</span></label>
	<label class="check"><input type="checkbox" bind:checked={c.preferences} /><span><b style="font-weight:550">Preferences</b><br />Remember your country, language and saved pieces.</span></label>
	<label class="check"><input type="checkbox" bind:checked={c.analytics} /><span><b style="font-weight:550">Analytics</b><br />Measure visitors, pages, products, traffic source, approximate country, bag contents and checkout activity using a random first-party browser identifier. Country is estimated locally from your IP address; analytics does not store it unless Marketing is also enabled. Analytics records are removed after 400 days. Turning Analytics off removes records linked to this browser.</span></label>
	<label class="check"><input type="checkbox" bind:checked={c.marketing} /><span><b style="font-weight:550">Marketing</b><br />If Analytics is also enabled, store your IP address with view events for marketing measurement. IP addresses are cleared after 365 days.</span></label>
	<p style="margin-block-start:14px"><button class="btn" type="button" onclick={() => { setConsent(c); saved = 'Your choices are saved.'; }}>Save my choices</button></p>
	<p role="status">{saved}</p>
	{#if consent.error}<p role="alert">{consent.error}</p>{/if}
</div>
