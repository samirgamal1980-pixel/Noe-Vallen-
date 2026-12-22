<script>
	import Media from '$lib/components/Media.svelte';
	let { s } = $props();
</script>

<div class={s.settings.space}>
	<div class="wrap">
		{#if s.settings.heading}<div class="head"><h2 class="d1">{s.settings.heading}</h2></div>{/if}
		<div class="mosaic">
			{#each s.items as b}<figure><Media media={b.image} ratio="r45" sizes="(min-width: 860px) 50vw, 100vw" max={1600} /></figure>{/each}
		</div>
	</div>
</div>
