<script>
	import { enhance } from '$app/forms';
	import { isEmail } from '$lib/util.js';
	let { s } = $props();
	let msg = $state('');
	let bad = $state(false);
	let busy = $state(false);
	const BAD = 'Enter an email address, for example name@example.com.';
</script>

<div class="s {s.settings.tone}" id="letters">
	<div class="wrap news">
		<div style="display:grid;gap:18px"><h2 class="d1">{s.settings.heading}</h2><p class="lede">{s.settings.text}</p></div>
		<div>
			<form
				class="letters"
				method="POST"
				action="/forms/newsletter"
				novalidate
				use:enhance={({ formData, cancel, formElement }) => {
					if (!isEmail(formData.get('email'))) {
						bad = true;
						msg = BAD;
						formElement.querySelector('input[type=email]')?.focus();
						return cancel();
					}
					bad = false;
					busy = true;
					return async ({ result }) => {
						busy = false;
						if (result.type === 'success') {
							msg = 'Thank you. Check your inbox and confirm your address to receive the letters.';
							formElement.reset();
						} else msg = result.type === 'failure' ? result.data?.message || BAD : 'Signing up is not available right now. Try again later.';
					};
				}}
			>
				<input type="email" name="email" required autocomplete="email" placeholder="Email address" aria-label="Email address" aria-describedby="letters-msg" aria-invalid={bad} />
				<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" />
				<input type="hidden" name="source" value="newsletter section" />
				<button class="cta" type="submit" disabled={busy}>Subscribe</button>
			</form>
			<p class="small" id="letters-msg" role="status" style="margin-block-start:14px">{#if msg}{msg}{:else}<span class="quiet">{s.settings.note}</span>{/if}</p>
		</div>
	</div>
</div>
