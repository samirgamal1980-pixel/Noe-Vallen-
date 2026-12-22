<script>
	let { s } = $props();
	const v = $derived(s.settings);
</script>

<div class="s {v.tone}">
	<div class="wrap">
		<div class="head"><h2 class="d1">{v.heading}</h2></div>
		<ol class="steps">
			{#each s.items as b}<li><h3 class="d2">{b.title}</h3><p class="measure">{b.text}</p></li>{/each}
		</ol>
		{#if v.note}<p class="note" style="max-width:62ch;margin-block-start:30px">{v.note}</p>{/if}
		{#if v.cta}<p style="margin-block-start:40px"><a class="btn" href={v.link || '/bespoke-request'}>{v.cta}</a></p>{/if}
	</div>
</div>
