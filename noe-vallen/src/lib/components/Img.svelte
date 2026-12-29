<script>
	import { src, srcset } from '$lib/img.js';
	import { campaignImage } from '$lib/image-overrides.js';
	/** media: { path, width, height, widths, alt } */
	let { media, sizes = '100vw', eager = false, alt = undefined, max = 2400, class: cls = '', hidden = false } = $props();
	const displayMedia = $derived(campaignImage(media));
</script>

{#if media?.path}
	<img
		src={src(media, Math.min(max, 960))}
		srcset={srcset(media, max)}
		{sizes}
		width={media.width}
		height={media.height}
		alt={alt ?? displayMedia?.alt ?? ''}
		loading={eager ? 'eager' : 'lazy'}
		fetchpriority={eager ? 'high' : undefined}
		decoding="async"
		class={cls || undefined}
		{hidden}
	/>
{/if}
