<script>
	import { page } from '$app/state';
	let { form } = $props();
</script>

<svelte:head><title>Reset your password | {page.data.site.wordmark}</title></svelte:head>

<div class="wrap pagewrap">
	<div class="auth">
		<h1 class="d1">Reset your password</h1>
		{#if form?.sent}
			<p class="lede">If {form.sent} has an account, a link to choose a new password is on its way.</p>
		{:else}
			{#if page.url.searchParams.get('expired')}<p class="notice notice--err">That link has expired. Ask for a new one below.</p>{/if}
			{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
			<form class="form" method="POST">
				<div class="field"><label for="f-email">Email address</label><input id="f-email" name="email" type="email" autocomplete="email" required value={form?.email || ''} /></div>
				<div><button class="btn" type="submit">Send the link</button></div>
			</form>
		{/if}
		<p class="small"><a class="link" href="/account/login">Back to sign in</a></p>
	</div>
</div>
