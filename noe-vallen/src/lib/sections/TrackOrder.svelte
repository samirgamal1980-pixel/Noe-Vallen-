<script>
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	let { s } = $props();
	let msg = $state('');
</script>

<div class="feature" style="align-items:start">
	<div style="display:grid;gap:22px">
		{#if s.settings.text}<p class="lede measure">{s.settings.text}</p>{/if}
		<form
			class="form"
			method="POST"
			action="/forms/track"
			use:enhance={() =>
				async ({ result }) => {
					if (result.type === 'redirect') goto(result.location);
					else msg = result.type === 'failure' ? result.data?.message : 'Something went wrong. Try again.';
				}}
		>
			<p class="small quiet">Enter your order number and the email address you used at checkout.</p>
			<div class="field"><label for="t-order">Order number</label><input id="t-order" name="order" inputmode="numeric" required /></div>
			<div class="field"><label for="t-email">Email address</label><input id="t-email" name="email" type="email" autocomplete="email" required /></div>
			<p class="err" role="alert" hidden={!msg}>{msg}</p>
			<div><button class="btn" type="submit">Track</button></div>
		</form>
	</div>
	<div class="rte">
		{@html s.settings.help}
		<p><a class="link" href="/account">Sign in to see your orders</a></p>
	</div>
</div>
