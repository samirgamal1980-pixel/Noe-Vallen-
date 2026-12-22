<script>
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data } = $props();
	const m = (c) => money(c, data.currency);
</script>

<h1>Overview</h1>
{#if !data.checks.payments || !data.checks.mail || data.checks.test || data.t.demo}
	<div class="ad-box ad-warn">
		<h2>Before you open the shop</h2>
		<ul>
			{#if !data.checks.payments}<li>Payments are not connected: set PAYMENT_PROVIDER and the provider's key. Checkout refuses orders until then.</li>{/if}
			{#if data.checks.test}<li>The payment key is a test key: no real money moves.</li>{/if}
			{#if !data.checks.mail}<li>Email is not set up (SMTP_HOST): emails are written to the server log instead of being sent.</li>{/if}
			{#if data.t.demo}<li>Demo content is in the shop. <a href="/admin/demo">Remove it</a> when your own products are ready.</li>{/if}
		</ul>
	</div>
{/if}
<div class="ad-stats">
	<div><b>{m(data.t.revenue)}</b><span>Sales, last 30 days</span></div>
	<div><b>{data.t.orders}</b><span>Orders, last 30 days</span></div>
	<div><b>{data.t.open_requests}</b><span>Open bespoke requests</span></div>
	<div><b>{data.t.products}</b><span>Products for sale</span></div>
	<div><b>{data.t.letters}</b><span>Newsletter readers</span></div>
</div>
<div class="ad-cols">
	<section class="ad-box">
		<h2>Latest orders</h2>
		{#if data.recent.length}
			<table class="ad-table"><tbody>{#each data.recent as o}<tr><td><a href="/admin/orders/{o.id}">{o.number}</a></td><td>{o.email}</td><td>{STATUS[o.status]}</td><td class="num">{m(o.total)}</td><td>{date(o.created_at, { day: 'numeric', month: 'short' })}</td></tr>{/each}</tbody></table>
		{:else}<p class="ad-quiet">No orders yet.</p>{/if}
	</section>
	<section class="ad-box">
		<h2>Low stock</h2>
		{#if data.low.length}
			<table class="ad-table"><tbody>{#each data.low as v}<tr><td><a href="/admin/products/{v.id}">{v.title}</a></td><td>{[v.colour, v.size].filter(Boolean).join(', ')}</td><td class="num">{v.stock}</td></tr>{/each}</tbody></table>
		{:else}<p class="ad-quiet">Nothing is running low.</p>{/if}
	</section>
</div>
