<script>
	import Media from '$lib/components/Media.svelte';
	let { s } = $props();
	const v = $derived(s.settings);
</script>

<div class="{v.tone === 's--ink' && v.bleed ? 's--flush' : 's'} {v.tone}">
	<div class={['wrap feature', v.flip && 'feature--flip', v.bleed && 'feature--bleed']}>
		<Media media={v.image} ratio={v.ratio} sizes="(min-width: 860px) 58vw, 100vw" max={1600} />
		<div class="feature__copy">
			<h2 class="d1">{v.heading}</h2>
			<div class="lede rte" style="max-width:46ch">{@html v.text}</div>
			{#if v.cta}<a class="link cta" href={v.link || '/'}>{v.cta}</a>{/if}
		</div>
	</div>
</div>
