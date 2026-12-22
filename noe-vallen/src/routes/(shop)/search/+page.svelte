<script>
	import { page } from '$app/state';
	import ProductList from '$lib/components/ProductList.svelte';
	let { data } = $props();
</script>

<svelte:head><title>{data.seo.title} | {page.data.site.wordmark}</title></svelte:head>

<ProductList list={data.list} title="Search" search={data.q} base="/search" suggestions={page.data.site.menus.suggestions?.items || []} />
{#if data.reads.length}
	<div class="wrap" style="margin-block:72px var(--gap);display:grid;gap:10px">
		<h2 class="d2">From the journal and pages</h2>
		<ul>{#each data.reads as r}<li><a class="link" href="/{r.path}">{r.title}</a></li>{/each}</ul>
	</div>
{/if}
