<script>
	let { data } = $props();
</script>

<div class="wrap empty" style="min-height:50vh;align-content:center">
	{#if data.ok}
		<h1 class="d1">You are on the list.</h1>
		<p class="lede measure">Thank you for confirming. Our letters will reach you from now on. Each one has a link to unsubscribe.</p>
	{:else}
		<h1 class="d1">This link has expired.</h1>
		<p class="lede measure">Sign up again at the bottom of any page and we will send a new one.</p>
	{/if}
	<p><a class="link cta" href="/">Back to the home page</a></p>
</div>
