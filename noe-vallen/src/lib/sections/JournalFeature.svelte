<script>
	import ArticleCard from '$lib/components/ArticleCard.svelte';
	let { s } = $props();
</script>

<div class="s">
	<div class="wrap">
		<div class="head"><h2 class="d1">{s.settings.heading}</h2><a class="link cta" href="/journal">{s.settings.cta}</a></div>
		<ul class="journal">
			{#each s.data.posts as p, i (p.slug)}<li><ArticleCard post={p} index={i + 1} /></li>{/each}
		</ul>
	</div>
</div>
