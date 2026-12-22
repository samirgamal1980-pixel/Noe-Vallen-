<script>
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<h1>Team</h1>
<p class="ad-quiet">Team members can use this admin: orders, the atelier desk with its measurements and images, products and pages. The owner can add and remove them.</p>
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if form?.done}<p class="ad-ok">{form.done}</p>{/if}
<div class="ad-box">
	<table class="ad-table">
		<tbody>{#each data.rows as r}<tr><td>{r.full_name || ''}<br /><small class="ad-quiet">{r.email}</small></td><td>{r.role === 'owner' ? 'Owner' : 'Team member'}</td><td>{#if r.role === 'staff' && data.me.role === 'owner'}<form method="POST" action="?/remove" use:enhance><input type="hidden" name="id" value={r.id} /><button class="ad-link ad-link--danger">Remove</button></form>{/if}</td></tr>{/each}</tbody>
	</table>
</div>
{#if data.me.role === 'owner'}
	<form class="ad-box ad-form" method="POST" action="?/add" use:enhance style="max-width:520px">
		<h2>Add a team member</h2>
		<p class="ad-quiet">They create a customer account on the shop first (Account → Create an account), then you add their email here.</p>
		<label class="ad-field"><span>Email address</span><input name="email" type="email" required /></label>
		<div><button class="ad-btn">Add</button></div>
	</form>
{/if}
