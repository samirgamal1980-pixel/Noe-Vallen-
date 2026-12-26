<script>
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data } = $props();
	const m = (c) => money(c, data.currency);
</script>

<h1>Overview</h1>
{#if !data.checks.whatsapp || !data.checks.mail || data.checks.test || data.t.demo}
	<div class="ad-box ad-warn">
		<h2>Before you open the shop</h2>
		<ul>
			{#if !data.checks.whatsapp}<li>Shop checkout is unavailable: set WHATSAPP_NUMBER so customers can request payment instructions.</li>{/if}
			{#if data.checks.test}<li>The bespoke payment provider is using a test key: no real money moves for hosted payment links.</li>{/if}
			{#if !data.checks.mail}<li>Email is not set up (SMTP_HOST): emails are written to the server log instead of being sent.</li>{/if}
			{#if data.t.demo}<li>Demo content is in the shop. <a href="/admin/demo">Remove it</a> when your own products are ready.</li>{/if}
		</ul>
	</div>
{/if}
{#if !data.checks.payments}<p class="ad-box ad-quiet">Hosted payment links for bespoke orders are not configured. Shop orders use WhatsApp.</p>{/if}
<div class="ad-stats">
	<div><b>{m(data.t.revenue)}</b><span>Sales, last 30 days</span></div>
	<div><b>{data.t.orders}</b><span>Orders, last 30 days</span></div>
	<div><b>{data.t.open_requests}</b><span>Open bespoke requests</span></div>
	<div><b>{data.t.products}</b><span>Products for sale</span></div>
	<div><b>{data.t.letters}</b><span>Newsletter readers</span></div>
	{#if data.owner}<div><b>{data.visitors}</b><span><a href="/admin/visitors">Unique visitors, last 30 days</a></span></div>{/if}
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
