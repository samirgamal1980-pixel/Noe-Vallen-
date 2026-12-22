<script>
	import { page } from '$app/state';
	let { form } = $props();
</script>

<svelte:head><title>Choose a new password | {page.data.site.wordmark}</title></svelte:head>

<div class="wrap pagewrap">
	<div class="auth">
		<h1 class="d1">Choose a new password</h1>
		{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
		<form class="form" method="POST">
			<div class="field"><label for="n-pass">New password <span class="opt">(at least 8 characters)</span></label><input id="n-pass" name="password" type="password" autocomplete="new-password" required minlength="8" /></div>
			<div><button class="btn" type="submit">Save the new password</button></div>
		</form>
	</div>
</div>
