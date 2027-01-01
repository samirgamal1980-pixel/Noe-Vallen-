<script>
	import Media from '$lib/components/Media.svelte';
	let { s } = $props();
</script>

<div class="split">
	{#each s.items as b}
		<a href={b.link || '/'} data-tone={b.tone}>
			<Media media={b.image} class="reveal" sizes={s.items.length === 1 ? '100vw' : '(min-width: 720px) 50vw, 100vw'} max={1600} />
			<span class="split__copy"><span class="d1">{b.title}</span><span class="link link--hover">{b.cta}</span></span>
		</a>
	{/each}
</div>
