<script>
	import { enhance } from '$app/forms';
	import { isEmail } from '$lib/util.js';
	let { s } = $props();
	const topics = $derived(String(s.settings.topics || '').split('\n').map((t) => t.trim()).filter(Boolean));
	let msg = $state('');
	let ok = $state(false);
	let busy = $state(false);
	let invalid = $state({});
	let msgEl = $state();
</script>

<div class="feature" style="align-items:start">
	<form
		method="POST"
		action="/forms/contact"
		novalidate
		use:enhance={({ formData, cancel, formElement }) => {
			invalid = {};
			for (const k of ['name', 'email', 'message']) {
				const v = String(formData.get(k) || '').trim();
				if (!v || (k === 'email' && !isEmail(v))) invalid[k] = true;
			}
			if (Object.keys(invalid).length) {
				ok = false;
				msg = 'Check the highlighted fields and send again.';
				requestAnimationFrame(() => formElement.querySelector('[aria-invalid=true]')?.focus());
				return cancel();
			}
			busy = true;
			return async ({ result }) => {
				busy = false;
				ok = result.type === 'success';
				msg = ok ? 'Your message has been sent. We will answer by email.' : result.type === 'failure' ? result.data?.message : 'Your message could not be sent. Try again in a moment, or write to us directly.';
				if (ok) formElement.reset();
				requestAnimationFrame(() => msgEl?.focus());
			};
		}}
	>
		<p class={ok ? 'note' : 'err'} role="status" tabindex="-1" bind:this={msgEl} hidden={!msg} style="margin-block-end:22px">{msg}</p>
		<div class="grid2">
			<div class="field"><label for="c-name">Name</label><input id="c-name" name="name" autocomplete="name" required maxlength="120" aria-invalid={!!invalid.name} /></div>
			<div class="field"><label for="c-email">Email address</label><input id="c-email" type="email" name="email" autocomplete="email" required maxlength="200" aria-invalid={!!invalid.email} /></div>
			<div class="field"><label for="c-topic">What is it about?</label><select id="c-topic" name="topic">{#each topics as t}<option>{t}</option>{/each}</select></div>
			<div class="field"><label for="c-order">Order number <span class="opt">(optional)</span></label><input id="c-order" name="order" maxlength="40" /></div>
			<div class="field span2"><label for="c-body">Message</label><textarea id="c-body" name="message" required maxlength="5000" aria-invalid={!!invalid.message}></textarea></div>
			<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" />
			<div class="span2"><button class={['btn', busy && 'is-busy']} type="submit" disabled={busy}><span>Send message</span></button></div>
		</div>
	</form>
	<div class="rte">{@html s.settings.details}</div>
</div>
