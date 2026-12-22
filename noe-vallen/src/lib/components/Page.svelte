<script>
	import { page as current } from '$app/state';
	import Sections from '$lib/sections/Sections.svelte';
	import Crumbs from './Crumbs.svelte';

	let { data } = $props();
	const p = $derived(data.page);
	const side = $derived(p.template === 'care' ? 'care' : p.template === 'legal' ? 'legal' : null);
	const nav = $derived(side ? current.data.site?.menus?.[side] : null);
	const here = $derived(current.url.pathname);
</script>

<svelte:head><title>{data.seo.title}{data.home ? '' : ` | ${current.data.site?.wordmark || ''}`}</title></svelte:head>

{#if p.template === 'sections'}
	<div class="sections">
		{#if !data.h1}<h1 class="vh">{p.title}</h1>{/if}
		<Sections sections={data.sections} title={p.title} />
		{#if p.body}<div class="wrap s--tight"><div class="rte">{@html p.body}</div></div>{/if}
	</div>
{:else}
	<div class="wrap pagewrap">
		<header style="display:grid;gap:14px"><Crumbs trail={[[p.title]]} /><h1 class="d1">{p.title}</h1></header>
		{#snippet body()}
			{#if data.sections.length}
				<div class="page__body">
					{#if p.body}<div class="rte">{@html p.body}</div>{/if}
					<Sections sections={data.sections} title={p.title} />
				</div>
			{:else}
				<div class="rte">{@html p.body}</div>
			{/if}
		{/snippet}
		{#if nav?.items?.length}
			<div class="care">
				<nav class="care__nav" aria-label="{nav.name}, related pages">
					<ul>{#each nav.items as n}<li><a href={n.url} aria-current={n.url === here ? 'page' : undefined}>{n.title}</a></li>{/each}</ul>
				</nav>
				<div>{@render body()}</div>
			</div>
		{:else}
			{@render body()}
		{/if}
	</div>
{/if}
