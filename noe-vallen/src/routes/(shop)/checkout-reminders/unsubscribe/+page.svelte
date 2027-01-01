<script>
	let { data, form } = $props();
</script>

<div class="wrap empty" style="min-height:50vh;align-content:center">
	<h1 class="d1">{form?.done ? 'You are unsubscribed.' : 'Unsubscribe from checkout reminders'}</h1>
	{#if form?.done}
		<p class="lede measure">We will not send you checkout reminder emails. Your other email preferences are unchanged.</p>
	{:else}
		<p class="lede measure">Confirm below to stop checkout reminder emails.</p>
		{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
		<form method="POST">
			<input type="hidden" name="token" value={data.token} />
			<button class="btn" type="submit">Unsubscribe</button>
		</form>
	{/if}
	<p><a class="link cta" href="/">Back to the home page</a></p>
</div>
