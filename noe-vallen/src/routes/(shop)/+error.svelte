<script>
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</title></svelte:head>

<div class="wrap empty" style="min-height:60vh;align-content:center;gap:22px">
	{#if page.status === 404}
		<h1 class="d1">This page does not exist.</h1>
		<p class="lede measure">The link may be old, or the piece may have left the collection.</p>
	{:else}
		<h1 class="d1">Something went wrong.</h1>
		<p class="lede measure">Try again in a moment. If it keeps happening, write to us.</p>
	{/if}
	<form action="/search" method="get" role="search" style="max-width:560px;width:100%">
		<div class="searchbox"><input type="search" name="q" placeholder="What are you looking for?" aria-label="What are you looking for?" /></div>
	</form>
	<p><a class="link cta" href="/">Back to the home page</a></p>
</div>
