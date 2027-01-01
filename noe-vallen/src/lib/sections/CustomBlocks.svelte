<script>
	import Img from '$lib/components/Img.svelte';
	import { safeBlockLink } from './schema.js';
	let { s } = $props();
</script>

<section class="{s.settings.spacing} {s.settings.tone}">
	<div class="wrap custom-blocks">
		{#if s.settings.heading}<h2 class="d1">{s.settings.heading}</h2>{/if}
		<div class:custom-blocks__columns={s.settings.layout === 'columns'} class="custom-blocks__items">
			{#each s.items as block}
				{#if block.kind === 'text' && block.text}<p class="lede custom-blocks__text">{block.text}</p>
				{:else if block.kind === 'image' && block.image?.path}<Img media={block.image} sizes="(min-width: 860px) 50vw, 100vw" />
				{:else if block.kind === 'button' && block.text && safeBlockLink(block.link)}<div><a class="btn" href={block.link}>{block.text}</a></div>
				{/if}
			{/each}
		</div>
	</div>
</section>

<style>
	.custom-blocks, .custom-blocks__items { display: grid; gap: 24px; }
	.custom-blocks__text { white-space: pre-line; }
	.custom-blocks__items :global(img) { width: 100%; height: auto; }
	@media (min-width: 860px) { .custom-blocks__columns { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; } }
</style>
