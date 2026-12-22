<script>
	import Img from './Img.svelte';
	/** A framed image: the ratio box keeps its shape even when no image is chosen yet. */
	let { media, ratio = '', class: cls = '', ...rest } = $props();
</script>

<span class={['media', ratio, cls].filter(Boolean).join(' ')}><Img {media} {...rest} /></span>
