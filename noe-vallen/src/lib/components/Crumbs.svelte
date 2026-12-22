<script>
	/** trail: [[label, url], …]; the last one is the current page. */
	let { trail } = $props();
	const all = $derived([['Home', '/'], ...trail]);
</script>

<nav aria-label="Breadcrumb">
	<ol class="crumbs">
		{#each all as [label, url], i}
			{#if i === all.length - 1 || !url}<li aria-current="page">{label}</li>{:else}<li><a href={url}>{label}</a></li>{/if}
		{/each}
	</ol>
</nav>
