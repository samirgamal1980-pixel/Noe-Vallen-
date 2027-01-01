<script>
	import { page } from '$app/state';
	import Media from '$lib/components/Media.svelte';
	import Sections from '$lib/sections/Sections.svelte';
	import StorefrontSlot from '$lib/components/StorefrontSlot.svelte';
	import { storefrontSlotVisible } from '$lib/storefront-layouts.js';
	import { date } from '$lib/util.js';
	let { data } = $props();
	const p = $derived(data.post);
</script>

<svelte:head><title>{p.title} | {page.data.site.wordmark}</title></svelte:head>

<article>
	<div class="wrap article" style="padding-block:clamp(30px,5vw,80px) clamp(24px,3vw,48px);display:grid;gap:18px">
		<nav aria-label="Breadcrumb"><ol class="crumbs"><li><a href="/journal">Journal</a></li><li aria-current="page">{p.title}</li></ol></nav>
		<h1 class="d1">{p.title}</h1>
		{#if p.excerpt}<div class="lede measure">{p.excerpt}</div>{/if}
		<p class="small quiet"><time datetime={new Date(p.date).toISOString()}>{date(p.date)}</time></p>
	</div>
	{#if p.cover}<div class="wrap article"><Media media={p.cover} ratio="r32" sizes="(min-width: 1180px) 1180px, 100vw" eager /></div>{/if}
	<div class="wrap article s--tight"><div class="rte">{@html p.body}</div></div>
	<div class="wrap article" style="padding-block-end:var(--gap-s);display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap">
		{#if data.prev}<a class="link" href="/journal/{data.prev.slug}">{data.prev.title}</a>{/if}
		{#if data.next}<a class="link" href="/journal/{data.next.slug}">{data.next.title}</a>{/if}
	</div>
</article>
<StorefrontSlot slot="article" />
{#if storefrontSlotVisible(page.data.storefrontLayout, 'more')}<Sections sections={data.sections} />{/if}
<StorefrontSlot slot="more" />
