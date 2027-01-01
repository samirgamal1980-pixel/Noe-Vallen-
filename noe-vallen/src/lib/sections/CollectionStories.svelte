<script>
	import Media from '$lib/components/Media.svelte';
	let { s } = $props();
</script>

<div class="s {s.settings.tone}">
	<div class="wrap">
		{#if s.settings.heading}
			<div class="head"><h2 class="d1">{s.settings.heading}</h2>{#if s.settings.cta}<a class="link cta" href={s.settings.link || '/collections'}>{s.settings.cta}</a>{/if}</div>
		{/if}
		<ul class="stories">
			{#each s.items as b, i}
				<li>
					<a href={b.cat?.url || b.link || '/collections'}>
						<Media media={b.image || b.cat?.image} ratio={i % 4 === 0 || i % 4 === 3 ? 'r45' : 'r34'} class="reveal" sizes={s.items.length === 1 ? '100vw' : '(min-width: 760px) 56vw, 100vw'} max={1600} />
						<span class="stories__t"><span class="d2">{b.title || b.cat?.title || ''}</span></span>
						{#if b.text}<span class="measure" style="max-width:44ch">{b.text}</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	</div>
</div>
