<script>
	let { data, form } = $props();
</script>

<h2>Account details</h2>
{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
<form class="form" method="POST" action="?/profile">
	<div class="field"><label for="d-name">Name</label><input id="d-name" name="name" autocomplete="name" value={data.me.name} /></div>
	<div class="field"><label for="d-phone">Phone number <span class="opt">(optional)</span></label><input id="d-phone" name="phone" type="tel" autocomplete="tel" value={data.me.phone} /></div>
	<div class="field"><label for="d-email">Email address</label><input id="d-email" value={data.me.email} disabled /></div>
	{#if form?.saved === 'profile'}<p class="note">Saved.</p>{/if}
	<div><button class="btn" type="submit">Save</button></div>
</form>
<h2 style="margin-block-start:30px">Checkout reminder emails</h2>
{#if data.remindersAvailable}
	<form class="form" method="POST" action="?/reminders">
		<p class="small">If you opt in, we may email you after your bag has been inactive for at least 24 hours to offer checkout help. Your bag stays in the browser you used. You can unsubscribe here or from the email. See our <a class="link" href="/privacy-policy">privacy policy</a>.</p>
		<label class="check"><input type="checkbox" name="reminders" value="yes" checked={data.reminderOptIn} /><span>Send me checkout reminder emails.</span></label>
		{#if form?.saved === 'reminders'}<p class="note" role="status">Reminder preference saved.</p>{/if}
		<div><button class="btn btn--line" type="submit">Save reminder preference</button></div>
	</form>
{:else}
	<p class="small">Checkout reminder emails are currently unavailable.</p>
	{#if data.reminderOptIn}
		<form class="form" method="POST" action="?/reminders">
			<p class="small">You can still withdraw your reminder consent.</p>
			<div><button class="btn btn--line" type="submit">Withdraw reminder consent</button></div>
		</form>
	{/if}
	{#if form?.saved === 'reminders'}<p class="note" role="status">Reminder preference saved.</p>{/if}
{/if}
<h2 style="margin-block-start:30px">Password</h2>
<form class="form" method="POST" action="?/password">
	<div class="field"><label for="d-pass">New password <span class="opt">(at least 8 characters)</span></label><input id="d-pass" name="password" type="password" autocomplete="new-password" minlength="8" required /></div>
	{#if form?.saved === 'password'}<p class="note">Your password is changed.</p>{/if}
	<div><button class="btn btn--line" type="submit">Change password</button></div>
</form>
<h2 style="margin-block-start:30px">Delete your account</h2>
<form class="form" method="POST" action="?/delete">
	<p class="small">This deletes your account and your saved wishlist. Past orders stay in our records for bookkeeping, without the link to an account.</p>
	<div class="field"><label for="d-confirm">Type DELETE to confirm</label><input id="d-confirm" name="confirm" autocomplete="off" /></div>
	<div><button class="btn btn--line" type="submit">Delete my account</button></div>
</form>
