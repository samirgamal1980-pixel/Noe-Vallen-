<script>
	import { page } from '$app/state';
	let { data, form } = $props();
</script>

<svelte:head><title>Sign in | {page.data.site.wordmark}</title></svelte:head>

<div class="wrap pagewrap">
	<div class="auth">
		<h1 class="d1">Sign in</h1>
		{#if page.url.searchParams.get('done') === 'reset'}<p class="note">Your password is changed. Sign in with the new one.</p>{/if}
		{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
		<form class="form" method="POST">
			<input type="hidden" name="next" value={data.next} />
			<div class="field"><label for="l-email">Email address</label><input id="l-email" name="email" type="email" autocomplete="email" required value={form?.email || ''} /></div>
			<div class="field"><label for="l-pass">Password</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required /></div>
			<div><button class="btn" type="submit">Sign in</button></div>
		</form>
		<p class="small"><a class="link" href="/account/forgot">Forgot your password?</a></p>
		<p class="small">New here? <a class="link" href="/account/register?next={encodeURIComponent(data.next)}">Create an account</a>. You can also check out as a guest.</p>
	</div>
</div>
