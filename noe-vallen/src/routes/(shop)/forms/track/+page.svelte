<script>
	let { form } = $props();
</script>

<div class="wrap empty" style="min-height:50vh;align-content:center">
	{#if form?.done}
		<h1 class="d1">Thank you.</h1>
		<p class="lede measure">We have it. If an email is on its way to you, check your inbox.</p>
	{:else if form?.message}
		<h1 class="d1">One more thing</h1>
		<p class="lede measure">{form.message}</p>
		
	{:else}
		<h1 class="d1">Nothing to see here</h1>
	{/if}
	<p><a class="link" href="/">Back to the home page</a></p>
</div>
