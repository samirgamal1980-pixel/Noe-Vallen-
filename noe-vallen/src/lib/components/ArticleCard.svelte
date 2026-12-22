<script>
	import Media from './Media.svelte';
	let { post, index = 3, heading = 'h3' } = $props();
	const big = $derived(index <= 2);
</script>

<a href="/journal/{post.slug}">
	<Media media={post.cover} ratio={big ? 'r32' : 'r45'} class="reveal" sizes={big ? '(min-width: 760px) 48vw, 100vw' : '(min-width: 760px) 32vw, 100vw'} alt={post.title} max={1600} />
	<svelte:element this={heading} class="d2">{post.title}</svelte:element>
	<p>{post.excerpt}</p>
	<span><span class="link link--hover small">Read the story</span></span>
</a>
