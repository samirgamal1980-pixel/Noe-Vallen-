<script>
	import Icon from './Icon.svelte';
	import Dialog from './Dialog.svelte';
	import BagLines from './BagLines.svelte';
	import ProductCard from './ProductCard.svelte';
	import { ui } from '$lib/state.svelte.js';
	import { convertedLineSubtotal } from '$lib/currency.js';
	import { money } from '$lib/util.js';
	import { afterNavigate } from '$app/navigation';

	let { bag, site } = $props();
	const subtotal = $derived(convertedLineSubtotal(bag.lines, site.baseCurrency, site.currency, site.exchangeRates));
	afterNavigate(() => (ui.bag = false));
</script>

<Dialog bind:open={ui.bag} class="drawer" label="Shopping bag" id="bag">
	<div class="drawer__head">
		<h2 class="d3">Shopping bag{bag.count ? ` (${bag.count})` : ''}</h2>
		<button class="icon-btn" type="button" aria-label="Close" onclick={() => (ui.bag = false)}><Icon name="close" /></button>
	</div>
	<div class="drawer__body">
		{#if bag.count}
			<ul><BagLines lines={bag.lines} /></ul>
			{#if bag.look.length}
				<div class="cart-recs">
					<h3 class="small" style="margin:26px 0 12px;font-weight:550">Complete the look</h3>
					<ul class="grid">{#each bag.look as c (c.id)}<li><ProductCard card={c} sizes="200px" /></li>{/each}</ul>
				</div>
			{/if}
		{:else}
			<div class="empty" style="padding-block:40px">
				<p class="d2">Your bag is empty.</p>
				<a class="btn" href="/women">Discover Women</a><a class="btn btn--line" href="/men">Discover Men</a>
			</div>
		{/if}
	</div>
	{#if bag.count}
		<div class="drawer__foot" style="display:grid;gap:14px">
			<p class="sum"><span>Subtotal</span><span class="price">{money(subtotal, site.currency, site.locale)} {site.currency}</span></p>
			<p class="micro quiet">{site.delivery_note}</p>
			<a class="btn btn--full" href="/checkout"><span>Proceed to checkout</span></a>
			<div class="line__row"><button class="link small" type="button" onclick={() => (ui.bag = false)}>Continue shopping</button><a class="link small" href="/bag">View bag</a></div>
		</div>
	{/if}
</Dialog>
