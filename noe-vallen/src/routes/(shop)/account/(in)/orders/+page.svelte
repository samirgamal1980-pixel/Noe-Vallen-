<script>
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data } = $props();
</script>

<h2>Orders</h2>
{#if data.orders.length}
	<table class="rows">
		<thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
		<tbody>{#each data.orders as o}<tr><td><a href="/order/{o.number}">{o.number}</a>{o.kind === 'bespoke' ? ' (bespoke)' : ''}</td><td>{date(o.created_at)}</td><td>{STATUS[o.status] || o.status}</td><td>{money(o.total, o.currency)}</td></tr>{/each}</tbody>
	</table>
{:else}
	<p class="quiet">No orders yet. Orders placed while signed in appear here.</p>
	<p><a class="btn" href="/collections/new-arrivals">See what is new</a></p>
{/if}
