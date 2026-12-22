<script>
	import { page } from '$app/state';
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data } = $props();
</script>

{#if page.url.searchParams.get('password') === 'changed'}<p class="note">Your password is changed.</p>{/if}
<p class="lede">Welcome{data.me.name ? `, ${data.me.name.split(' ')[0]}` : ''}.</p>
<section style="display:grid;gap:14px">
	<h2>Recent orders</h2>
	{#if data.orders.length}
		<table class="rows">
			<thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
			<tbody>{#each data.orders as o}<tr><td><a href="/order/{o.number}">{o.number}</a></td><td>{date(o.created_at)}</td><td>{STATUS[o.status] || o.status}</td><td>{money(o.total, o.currency)}</td></tr>{/each}</tbody>
		</table>
		<p><a class="link small" href="/account/orders">All orders</a></p>
	{:else}<p class="quiet">No orders yet.</p>{/if}
</section>
<section style="display:grid;gap:14px">
	<h2>Bespoke requests</h2>
	{#if data.requests.length}
		<ul>{#each data.requests as r}<li><a class="link" href="/account/bespoke#{r.ref}">{r.ref}</a>: {r.status}, {date(r.created_at)}</li>{/each}</ul>
	{:else}<p class="quiet">No bespoke requests. <a class="link" href="/bespoke">Discover the bespoke service</a>.</p>{/if}
</section>
