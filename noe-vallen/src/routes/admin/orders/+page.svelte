<script>
	import { enhance } from '$app/forms';
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data, form } = $props();
	const tabs = [['open', 'To send', 'paid'], ['pending', 'Waiting for payment', 'pending'], ['shipped', 'Shipped', 'shipped'], ['completed', 'Completed', 'completed'], ['cancelled', 'Cancelled', 'cancelled'], ['refunded', 'Refunded', 'refunded'], ['failed', 'Failed', 'failed'], ['all', 'All', null]];
</script>

<div class="ad-dashboard-head"><div><p class="ad-eyebrow">NOE VALLEN / OPERATIONS</p><h1>Orders</h1><p class="ad-quiet">Manage payments, fulfilment and checkout reminders.</p></div></div>
{#if form?.message}<p class="ad-box ad-err" role="alert">{form.message}</p>{:else if form?.done}<p class="ad-ok" role="status">{form.done}</p>{/if}
<section class="ad-box">
	<div class="ad-section-head"><div><p class="ad-eyebrow">ORDER MANAGEMENT</p><h2>Orders and fulfilment</h2></div></div>
	<nav class="ad-tabs" aria-label="Order status">{#each tabs as [k, l, count]}<a href="?status={k}&q={encodeURIComponent(data.q)}" aria-current={data.status === k ? 'page' : undefined}>{l}{count && data.counts[count] ? ` (${data.counts[count]})` : ''}</a>{/each}</nav>
	<form class="ad-tools ad-order-search"><input type="hidden" name="status" value={data.status} /><label><span class="vh">Search orders by number, name or email</span><input class="ad-in" type="search" name="q" value={data.q} placeholder="Number, name or email" /></label><button class="ad-btn ad-btn--line ad-btn--small">Search</button>{#if data.q}<a class="ad-link" href="?status={data.status}">Clear</a>{/if}</form>
	<p class="ad-quiet">Showing up to 300 orders, newest first.</p>
	<div class="ad-table-scroll">
	<table class="ad-table">
		<thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Status</th><th scope="col" class="num">Total</th><th scope="col">Date</th><th scope="col">Actions</th></tr></thead>
		<tbody>
			{#each data.rows as o}
				<tr>
					<td><a href="/admin/orders/{o.id}">{o.number}</a>{#if o.kind === 'bespoke'} <span class="ad-badge">bespoke</span>{/if}</td>
					<td>{o.name || ''}<br /><small class="ad-quiet">{o.email}</small></td>
					<td><span class={['ad-badge', o.status === 'paid' && 'ad-badge--hot']}>{o.status === 'paid' && o.kind === 'shop' ? 'Paid, to send' : STATUS[o.status]}</span></td>
					<td class="num">{money(o.total, o.currency)}</td>
					<td>{date(o.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
					<td>
						<a class="ad-link" href="/admin/orders/{o.id}">Open</a>
						{#if o.status === 'pending' && o.payment_provider === 'whatsapp'}
							<form class="ad-order-action" method="POST" action="?/whatsappPaid" use:enhance onsubmit={(event) => { if (!confirm(`Confirm the funds arrived for order ${o.number}?`)) event.preventDefault(); }}>
								<input type="hidden" name="id" value={o.id} />
								<button class="ad-btn ad-btn--line ad-btn--small" type="submit">Confirm WhatsApp payment</button>
							</form>
						{/if}
					</td>
				</tr>
			{:else}<tr><td colspan="6" class="ad-quiet">No orders here.</td></tr>{/each}
		</tbody>
	</table>
	</div>
</section>
<section class="ad-box">
	<div class="ad-section-head"><div><p class="ad-eyebrow">CUSTOMER CARE</p><h2>Checkout reminders</h2></div></div>
	{#if !data.remindersEnabled}
		<p class="ad-quiet">Checkout reminders are not enabled. Apply the reminder migration and configure the service before enabling them.</p>
	{:else}
		<p class="ad-quiet">Opted-in account holders only, after at least 24 hours without a bag change. One reminder per bag activity, with at least seven days between emails. Automatic sending runs while the server is running.</p>
		{#if data.reminderProblem}<p class="ad-warn ad-reminder-warning" role="alert">{data.reminderProblem} Reminders cannot be sent.</p>{/if}
		<div class="ad-table-scroll"><table class="ad-table">
			<thead><tr><th scope="col">Customer</th><th scope="col">Bag last changed</th><th scope="col">Reminder</th></tr></thead>
			<tbody>{#each data.reminders as reminder}
				<tr><td>{reminder.full_name || 'Customer'}<br /><small class="ad-quiet">{reminder.email}</small></td>
					<td>{date(reminder.updated_at, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
					<td>
						{#if reminder.pending_reminder}<span class="ad-quiet">Delivery in progress or result unknown. Check the email provider.</span>
						{:else if reminder.last_attempt === 'sent' || reminder.cooling_down}<span class="ad-quiet">Recently sent</span>
						{:else}
							{#if reminder.last_attempt === 'failed'}<small class="ad-err">Delivery failed or could not be confirmed. Check the email provider before retrying.</small>{/if}
							<form method="POST" action="?/reminder" use:enhance onsubmit={(event) => { if (!confirm('Send this customer a checkout reminder email?')) event.preventDefault(); }}>
								<input type="hidden" name="id" value={reminder.id} />
								<button class="ad-btn ad-btn--line ad-btn--small" disabled={!!data.reminderProblem}>{reminder.last_attempt === 'failed' ? 'Retry reminder' : 'Send reminder'}</button>
							</form>
						{/if}
					</td></tr>
			{:else}<tr><td colspan="3" class="ad-quiet">No inactive opted-in bags to show.</td></tr>{/each}</tbody>
		</table></div>
	{/if}
</section>
