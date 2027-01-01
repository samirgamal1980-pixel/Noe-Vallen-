<script>
	import { page } from '$app/state';
	import ArticleCard from '$lib/components/ArticleCard.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import Sections from '$lib/sections/Sections.svelte';
	import StorefrontSlot from '$lib/components/StorefrontSlot.svelte';
	import { storefrontSlotVisible } from '$lib/storefront-layouts.js';
	let { data } = $props();
</script>

<svelte:head><title>{data.seo.title} | {page.data.site.wordmark}</title></svelte:head>

<div class="wrap" style="padding-block-end:var(--gap)">
	<header class="plp__head"><h1 class="d1">{data.title}</h1>{#if data.intro}<div class="lede measure">{@html data.intro}</div>{/if}</header>
	{#if data.posts.length}
		<ul class="journal">{#each data.posts as p, i (p.slug)}<li><ArticleCard post={p} index={(data.page - 1) * 12 + i + 1} heading="h2" /></li>{/each}</ul>
		{#if data.pages > 1}
			<nav class="pager" aria-label="Pages">
				{#if data.page > 1}<a href="?page={data.page - 1}"><Icon name="prev" /><span class="vh">Previous</span></a>{/if}
				{#each Array.from({ length: data.pages }, (_, i) => i + 1) as n}{#if n === data.page}<span aria-current="page">{n}</span>{:else}<a href="?page={n}">{n}</a>{/if}{/each}
				{#if data.page < data.pages}<a href="?page={data.page + 1}"><Icon name="next" /><span class="vh">Next</span></a>{/if}
			</nav>
		{/if}
	{:else}
		<p class="lede">The first stories will appear here soon.</p>
	{/if}
</div>
<StorefrontSlot slot="stories" />
{#if storefrontSlotVisible(page.data.storefrontLayout, 'newsletter')}<Sections sections={data.sections} />{/if}
<StorefrontSlot slot="newsletter" />
