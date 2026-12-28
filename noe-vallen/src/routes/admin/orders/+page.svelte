<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data, form } = $props();
	const tabs = [['open', 'To send'], ['pending', 'Waiting for payment'], ['shipped', 'Shipped'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['all', 'All']];
</script>

<h1>Orders</h1>
<nav class="ad-tabs">{#each tabs as [k, l]}<a href="?status={k}" aria-current={data.status === k ? 'page' : undefined}>{l}{k === 'open' && data.counts.paid ? ` (${data.counts.paid})` : ''}{k === 'pending' && data.counts.pending ? ` (${data.counts.pending})` : ''}</a>{/each}</nav>
<form class="ad-tools" style="margin-bottom:14px"><input type="hidden" name="status" value={data.status} /><input class="ad-in" style="width:280px" type="search" name="q" value={data.q} placeholder="Number, name or email" /><button class="ad-btn ad-btn--line ad-btn--small">Search</button></form>
{#if form?.message}<p class="ad-box ad-err" role="alert">{form.message}</p>{:else if form?.done}<p class="ad-ok" role="status">{form.done}</p>{/if}
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Order</th><th>Customer</th><th>Status</th><th class="num">Total</th><th>Date</th><th>Action</th></tr></thead>
		<tbody>
			{#each data.rows as o}
				<tr>
					<td><a href="/admin/orders/{o.id}">{o.number}</a>{#if o.kind === 'bespoke'} <span class="ad-badge">bespoke</span>{/if}</td>
					<td>{o.name || ''}<br /><small class="ad-quiet">{o.email}</small></td>
					<td><span class={['ad-badge', o.status === 'paid' && 'ad-badge--hot']}>{o.status === 'paid' && o.kind === 'shop' ? 'Paid, to send' : STATUS[o.status]}</span></td>
					<td class="num">{money(o.total, o.currency)}</td>
					<td>{date(o.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
					<td>
						{#if o.status === 'pending' && o.payment_provider === 'whatsapp'}
							<form method="POST" action="?/whatsappPaid" use:enhance onsubmit={(event) => { if (!confirm(`Confirm the funds arrived for order ${o.number}?`)) event.preventDefault(); }}>
								<input type="hidden" name="id" value={o.id} />
								<button class="ad-btn ad-btn--line ad-btn--small" type="submit">Confirm WhatsApp payment</button>
							</form>
						{:else}
							<a class="ad-link" href="/admin/orders/{o.id}">Open</a>
						{/if}
					</td>
				</tr>
			{:else}<tr><td colspan="6" class="ad-quiet">No orders here.</td></tr>{/each}
		</tbody>
	</table>
</div>
