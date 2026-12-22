<script>
	import { onMount } from 'svelte';
	let ref = $state('');
	let box = $state();
	onMount(() => {
		try {
			ref = sessionStorage.getItem('nv:bespoke-ref') || '';
		} catch {}
		box?.focus();
	});
</script>

<div class="wrap empty" style="min-height:70vh;align-content:center;gap:26px" tabindex="-1" data-received bind:this={box}>
	<h1 class="d1">Your Vision Has Been Received.</h1>
	<p class="lede measure">Thank you for sharing your design with us. Our team will review your request and contact you to discuss the next steps.</p>
	{#if ref}<p>Your reference: <b style="font-weight:550">{ref}</b></p>{/if}
	<a class="link cta" href="/women">Return to the Women’s collection</a>
</div>
