<script>
	import Media from '$lib/components/Media.svelte';
	let { s } = $props();
	const v = $derived(s.settings);
</script>

<div class="s {v.tone}">
	<div class="wrap atelier">
		<div class="atelier__pics">
			<Media media={v.image1} ratio="r32" sizes="66vw" max={1600} />
			<Media media={v.image2} ratio="r34" sizes="33vw" max={960} />
		</div>
		<div class="atelier__copy">
			<h2 class="d1">{v.heading}</h2>
			<p class="lede">{v.text}</p>
			{#if v.cta}<a class="btn" href={v.link || '/bespoke'}>{v.cta}</a>{/if}
		</div>
	</div>
</div>
