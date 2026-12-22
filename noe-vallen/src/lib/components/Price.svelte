<script>
	import { page } from '$app/state';
	import { money } from '$lib/util.js';
	let { price, compare = null, from = false } = $props();
	const cur = $derived(page.data.site?.currency || 'EUR');
	const loc = $derived(page.data.site?.locale || 'en-IE');
</script>

<span class="price"
	>{#if compare && compare > price}<s><span class="vh">Was </span>{money(compare, cur, loc)}</s><span class="vh">Now </span>{/if}{#if from}From
	{/if}{money(price, cur, loc)}</span
>
