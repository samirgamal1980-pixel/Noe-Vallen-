<script>
	import { page } from '$app/state';
	import { moneyIn } from '$lib/util.js';
	let { price, compare = null, from = false } = $props();
	const cur = $derived(page.data.site?.currency || 'EUR');
	const base = $derived(page.data.site?.baseCurrency || cur);
	const loc = $derived(page.data.site?.locale || 'en-IE');
	const rates = $derived(page.data.site?.exchangeRates || {});
</script>

<span class="price"
	>{#if compare && compare > price}<s><span class="vh">Was </span>{moneyIn(compare, base, cur, loc, rates, 'narrowSymbol', page.data.language)}</s><span class="vh">Now </span>{/if}{#if from}From
	{/if}{moneyIn(price, base, cur, loc, rates, 'narrowSymbol', page.data.language)}<span class="vh"> {cur}</span></span
>
