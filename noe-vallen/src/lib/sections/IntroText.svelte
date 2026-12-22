<script>
	let { s, h1 = false } = $props();
	const v = $derived(s.settings);
</script>

<div class="{v.space} {v.tone}">
	<div class="wrap">
		{#if v.heading}<svelte:element this={h1 ? 'h1' : 'h2'} class="d1" style="margin-block-end:clamp(24px,3vw,44px)">{v.heading}</svelte:element>{/if}
		<p class="d2" style="max-width:24em">{v.text}</p>
		{#if v.cta}<p style="margin-block-start:28px"><a class="link cta" href={v.link || '/'}>{v.cta}</a></p>{/if}
	</div>
</div>
