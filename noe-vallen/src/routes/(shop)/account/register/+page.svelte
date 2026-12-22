<script>
	import { page } from '$app/state';
	let { form } = $props();
</script>

<svelte:head><title>Create an account | {page.data.site.wordmark}</title></svelte:head>

<div class="wrap pagewrap">
	<div class="auth">
		<h1 class="d1">Create an account</h1>
		{#if form?.sent}
			<p class="lede">Check your inbox at {form.sent}. Open the link in our email to confirm your address, and your account is ready.</p>
		{:else}
			<p class="lede measure">Keep your orders, bespoke requests and wishlist together.</p>
			{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
			<form class="form" method="POST">
				<div class="field"><label for="r-name">Name</label><input id="r-name" name="name" autocomplete="name" required value={form?.name || ''} /></div>
				<div class="field"><label for="r-email">Email address</label><input id="r-email" name="email" type="email" autocomplete="email" required value={form?.email || ''} /></div>
				<div class="field"><label for="r-pass">Password <span class="opt">(at least 8 characters)</span></label><input id="r-pass" name="password" type="password" autocomplete="new-password" required minlength="8" /></div>
				<p class="small quiet">We use your details for your account and orders, as described in the <a class="link" href="/privacy-policy">privacy policy</a>.</p>
				<div><button class="btn" type="submit">Create account</button></div>
			</form>
			<p class="small">Already have an account? <a class="link" href="/account/login">Sign in</a></p>
		{/if}
	</div>
</div>
