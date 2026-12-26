<script>
	import { enhance } from '$app/forms';
	import { ROLE_LABELS, STAFF_ROLES } from '$lib/admin-permissions.js';
	let { data, form } = $props();
	let newRole = $state('store_manager');
</script>

<h1>Team</h1>
<p class="ad-quiet">Assign each person only the admin areas needed for their role. Super Admins cannot manage team access, settings or finance; only the owner can change roles.</p>
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if form?.done}<p class="ad-ok">{form.done}</p>{/if}
<div class="ad-box">
	<table class="ad-table">
		<tbody>{#each data.rows as r}<tr>
			<td>{r.full_name || ''}<br /><small class="ad-quiet">{r.email}</small></td>
			<td>{ROLE_LABELS[r.role] || 'Team member'}</td>
			<td>{#if r.role !== 'owner' && data.me.role === 'owner'}
				<form method="POST" action="?/changeRole" use:enhance style="display:flex;gap:8px;align-items:center">
					<input type="hidden" name="id" value={r.id} />
					<select name="role" value={r.role === 'staff' ? 'store_manager' : r.role}>{#each STAFF_ROLES as role}<option value={role}>{ROLE_LABELS[role]}</option>{/each}</select>
					<button class="ad-link">Save role</button>
				</form>
				<form method="POST" action="?/remove" use:enhance><input type="hidden" name="id" value={r.id} /><button class="ad-link ad-link--danger">Remove</button></form>
			{/if}</td>
		</tr>{/each}</tbody>
	</table>
</div>
{#if data.me.role === 'owner'}
	<form class="ad-box ad-form" method="POST" action="?/add" use:enhance style="max-width:520px">
		<h2>Add a team member</h2>
		<p class="ad-quiet">They create a customer account on the shop first (Account → Create an account), then you add their email here.</p>
		<label class="ad-field"><span>Email address</span><input name="email" type="email" required /></label>
		<label class="ad-field"><span>Role</span><select name="role" bind:value={newRole}>{#each STAFF_ROLES as role}<option value={role}>{ROLE_LABELS[role]}</option>{/each}</select></label>
		<div><button class="ad-btn">Add</button></div>
	</form>
{/if}
