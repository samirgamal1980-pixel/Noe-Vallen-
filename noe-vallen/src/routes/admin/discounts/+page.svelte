<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<div class="ad-bar"><h1>Discounts</h1></div>
<p class="ad-quiet">Percentage codes apply to the product subtotal, not delivery. New codes are inactive until enabled. Expiry is at the end of the selected date in UTC. Pending orders reserve a use until cancelled.</p>
{#if form?.message}<p class="ad-box ad-err" role="alert">{form.message}</p>{:else if form?.saved}<p class="ad-box ad-ok" role="status">{form.saved}</p>{/if}

<form class="ad-box ad-form" method="POST" action="?/save" use:enhance>
	<h2>Create a percentage code</h2>
	<div class="ad-grid3">
		<label class="ad-field"><span>Code</span><input name="code" maxlength="32" required /></label>
		<label class="ad-field"><span>Percentage off</span><input name="percent" type="number" min="1" max="99" required /></label>
		<label class="ad-field"><span>Maximum uses (optional)</span><input name="max_uses" type="number" min="1" /></label>
		<label class="ad-field"><span>Expires on (optional, UTC)</span><input name="expires_on" type="date" /></label>
	</div>
	<div><button class="ad-btn">Create inactive code</button></div>
</form>

<section class="ad-box">
	<h2>Your codes</h2>
	{#each data.rows as row (row.id)}
		<form class="ad-item ad-form" method="POST" action="?/save" use:enhance>
			<input type="hidden" name="id" value={row.id} />
			<div class="ad-bar"><b>{row.code}</b><span class="ad-quiet">{row.uses} use{row.uses === 1 ? '' : 's'} reserved or completed</span></div>
			<div class="ad-grid3">
				<label class="ad-field"><span>Percentage off</span><input name="percent" type="number" min="1" max="99" value={row.percent} required /></label>
				<label class="ad-field"><span>Maximum uses (optional)</span><input name="max_uses" type="number" min="1" value={row.max_uses ?? ''} /></label>
				<label class="ad-field"><span>Expires on (optional, UTC)</span><input name="expires_on" type="date" value={row.expires_on || ''} /></label>
			</div>
			<label class="ad-check"><input name="active" type="checkbox" value="yes" checked={row.active} /> Enabled</label>
			<div><button class="ad-btn ad-btn--line ad-btn--small">Save</button></div>
		</form>
	{:else}
		<p class="ad-quiet">No discount codes have been created.</p>
	{/each}
</section>
