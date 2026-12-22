<script>
	import { onMount } from 'svelte';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import { seen, fetchCards } from '$lib/state.svelte.js';
	let { s = { settings: { heading: 'Recently viewed', limit: 4 } }, current = null } = $props();
	let list = $state([]);
	onMount(async () => {
		const ids = seen.list().filter((id) => id !== current).slice(0, Number(s.settings.limit) || 4);
		list = await fetchCards(ids);
	});
</script>

{#if list.length}
	<div class="s--tight">
		<div class="wrap head" style="margin-block-end:28px"><h2 class="d2">{s.settings.heading}</h2></div>
		<div class="wrap"><ul class="grid">{#each list as c (c.id)}<li><ProductCard card={c} /></li>{/each}</ul></div>
	</div>
{/if}
