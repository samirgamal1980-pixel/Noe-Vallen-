<script>
	import SizeTables from '$lib/components/SizeTables.svelte';
	import MeasureGuide from '$lib/components/MeasureGuide.svelte';
	let { s } = $props();
</script>

{#if s.settings.text}<p class="lede measure" style="margin-block-end:clamp(30px,4vw,56px)">{s.settings.text}</p>{/if}
<SizeTables guide="women" />
<section style="display:grid;gap:30px;margin-block-start:30px"><h2 class="d2">How to measure</h2><MeasureGuide /></section>
