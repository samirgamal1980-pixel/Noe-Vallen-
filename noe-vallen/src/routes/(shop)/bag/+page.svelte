<script>
	import { page } from '$app/state';
	import { convertedLineSubtotal } from '$lib/currency.js';
	import BagLines from '$lib/components/BagLines.svelte';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import StorefrontSlot from '$lib/components/StorefrontSlot.svelte';
	import { storefrontSlotVisible } from '$lib/storefront-layouts.js';
	import { money } from '$lib/util.js';
	let { form } = $props();
	const bag = $derived(page.data.bag);
	const site = $derived(page.data.site);
	const subtotal = $derived(convertedLineSubtotal(bag.lines, site.baseCurrency, site.currency, site.exchangeRates));
</script>

<svelte:head><title>Shopping bag | {site.wordmark}</title></svelte:head>

<div class="wrap">
	<header class="plp__head"><h1 class="d1">Shopping bag</h1></header>
	{#if form?.message}<p class="notice notice--err">{form.message}</p>{/if}
	{#if !bag.count}
		<div class="empty" style="padding-block-start:0">
			<p class="lede">Your bag is empty.</p>
			<div style="display:flex;flex-wrap:wrap;gap:10px"><a class="btn" href="/women">Discover Women</a><a class="btn btn--line" href="/men">Discover Men</a></div>
		</div>
	{:else}
		<div class="cartpage" style="padding-block-end:var(--gap)">
			<ul style="border-top:1px solid var(--line)"><BagLines lines={bag.lines} /></ul>
			<div class="cartpage__side" style="display:grid;gap:18px">
				<p class="sum"><span>Subtotal</span><span class="price">{money(subtotal, site.currency, site.locale)} {site.currency}</span></p>
				<p class="small quiet">{site.delivery_note}</p>
				<a class="btn btn--full" href="/checkout"><span>Proceed to checkout</span></a>
				<a class="link small" style="justify-self:center" href="/collections/new-arrivals">Continue shopping</a>
				<p class="micro quiet">At checkout, WhatsApp will open with your order details so we can send payment instructions. We confirm payment after it arrives.</p>
			</div>
		</div>
	{/if}
</div>
<StorefrontSlot slot="bag" />
{#if bag.count && storefrontSlotVisible(page.data.storefrontLayout, 'look') && bag.look.length}
	<div class="wrap"><div class="s--tight"><h2 class="d2" style="margin-block-end:28px">Complete the look</h2><ul class="grid">{#each bag.look as c (c.id)}<li><ProductCard card={c} /></li>{/each}</ul></div></div>
{/if}
<StorefrontSlot slot="look" />
