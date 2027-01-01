<script>
	import { page } from '$app/state';
	import Img from '$lib/components/Img.svelte';
	import ProductList from '$lib/components/ProductList.svelte';
	import RecentlyViewed from '$lib/sections/RecentlyViewed.svelte';
	import StorefrontSlot from '$lib/components/StorefrontSlot.svelte';
	import { storefrontSlotVisible } from '$lib/storefront-layouts.js';
	let { data } = $props();
</script>

<svelte:head><title>{data.cat.title} | {page.data.site.wordmark}</title></svelte:head>

{#if storefrontSlotVisible(page.data.storefrontLayout, 'image') && data.cat.image}
	<div class="hero hero--low" data-tone="dark"><picture><Img media={data.cat.image} sizes="100vw" eager alt="" /></picture></div>
{/if}
<StorefrontSlot slot="image" />
<ProductList list={data.list} title={data.cat.title} trail={data.trail} description={data.cat.intro} base="/collections/{data.cat.slug}" />
<StorefrontSlot slot="products" />
{#if storefrontSlotVisible(page.data.storefrontLayout, 'recent')}<RecentlyViewed />{/if}
<StorefrontSlot slot="recent" />
