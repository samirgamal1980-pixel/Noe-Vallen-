<script>
	import ProductCard from '$lib/components/ProductCard.svelte';
	let { s } = $props();
</script>

<div class="s {s.settings.tone}">
	<div class="wrap">
		<div class="head"><h2 class="d1">{s.settings.heading}</h2><a class="link cta" href={s.data.cat.url}>{s.settings.cta}</a></div>
		<ul class="sig">
			{#each s.data.cards as c, i (c.id)}<li><ProductCard card={c} sizes={i % 3 === 0 ? '(min-width: 760px) 48vw, 100vw' : '(min-width: 760px) 24vw, 100vw'} /></li>{/each}
		</ul>
	</div>
</div>
