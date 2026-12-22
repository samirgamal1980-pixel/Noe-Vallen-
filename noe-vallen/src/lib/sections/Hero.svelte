<script>
	import Img from '$lib/components/Img.svelte';
	import { src, srcset } from '$lib/img.js';
	let { s, h1 = false } = $props();
	const v = $derived(s.settings);
	const cls = $derived({ mid: ' hero--mid', low: ' hero--low' }[v.height] || '');
	const video = $derived(/^https:\/\/[^\s"]+\.(mp4|webm)(\?[^\s"]*)?$/i.test(v.video || '') ? v.video : '');
</script>

<div class="hero{cls}" data-tone={v.tone} data-overlay={v.overlay ? '' : undefined} style="--focus:50% 50%">
	{#if video}
		<div class="hero__media"><video autoplay loop muted playsinline poster={v.image ? src(v.image, 1600) : undefined}><source src={video} type={video.endsWith('webm') ? 'video/webm' : 'video/mp4'} /></video></div>
	{:else if v.image}
		<picture>
			{#if v.image_mobile}<source media="(max-width: 719px)" srcset={srcset(v.image_mobile, 1600)} sizes="100vw" />{/if}
			<Img media={v.image} sizes="100vw" eager />
		</picture>
	{/if}
	<div class="hero__copy">
		<svelte:element this={h1 ? 'h1' : 'h2'} class={v.height === 'full' ? 'd0' : 'd1'}>{v.heading}</svelte:element>
		<div class="hero__foot">
			{#if v.text}<p class="lede">{v.text}</p>{/if}
			{#if v.cta1 || v.cta2}
				<div class="hero__links">
					{#if v.cta1}<a class="link cta" href={v.link1 || '/'}>{v.cta1}</a>{/if}
					{#if v.cta2}<a class="link cta" href={v.link2 || '/'}>{v.cta2}</a>{/if}
				</div>
			{/if}
		</div>
	</div>
</div>
