<script>
	import Icon from '$lib/components/Icon.svelte';
	import ProductCard from '$lib/components/ProductCard.svelte';
	let { s } = $props();
	let rail = $state();
	function go(dir) {
		const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const rtl = getComputedStyle(rail).direction === 'rtl' ? -1 : 1;
		rail.scrollBy({ left: dir * rail.clientWidth * 0.6 * rtl, behavior: calm ? 'auto' : 'smooth' });
	}
</script>

<div class="s {s.settings.tone}">
	<div class="wrap head">
		<h2 class="d1">{s.settings.heading}</h2>
		<div style="display:flex;align-items:center;gap:20px">
			<div class="rail-nav">
				<button class="icon-btn" type="button" aria-label="Previous" onclick={() => go(-1)}><Icon name="prev" /></button>
				<button class="icon-btn" type="button" aria-label="Next" onclick={() => go(1)}><Icon name="next" /></button>
			</div>
			<a class="link cta" href={s.data.cat.url}>{s.settings.cta}</a>
		</div>
	</div>
	<ul class="rail" tabindex="-1" bind:this={rail}>
		{#each s.data.cards as c (c.id)}<li><ProductCard card={c} sizes="(min-width: 1000px) 22vw, 66vw" /></li>{/each}
	</ul>
</div>
