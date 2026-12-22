<script>
	import { page } from '$app/state';
	import Img from '$lib/components/Img.svelte';
	import ProductList from '$lib/components/ProductList.svelte';
	import RecentlyViewed from '$lib/sections/RecentlyViewed.svelte';
	let { data } = $props();
</script>

<svelte:head><title>{data.cat.title} | {page.data.site.wordmark}</title></svelte:head>

{#if data.cat.image}
	<div class="hero hero--low" data-tone="dark"><picture><Img media={data.cat.image} sizes="100vw" eager alt="" /></picture></div>
{/if}
<ProductList list={data.list} title={data.cat.title} trail={data.trail} description={data.cat.intro} base="/collections/{data.cat.slug}" />
<RecentlyViewed />
