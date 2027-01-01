<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { money, date, countryName } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	let { data, form } = $props();
	const o = $derived(data.o);
	const m = (c) => money(c, o.currency);
	const addr = (a) => (a ? [a.name, a.line1, a.line2, [a.postcode, a.city].filter(Boolean).join(' '), a.region, a.country ? countryName(a.country) : ''].filter(Boolean) : []);
	const when = (d) => date(d, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
</script>

<div class="ad-bar">
	<h1>Order {o.number}</h1>
	<span class={['ad-badge', o.status === 'paid' && 'ad-badge--hot']}>{STATUS[o.status]}</span>
</div>
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if form?.done}<p class="ad-ok" role="status">{form.done}</p>{/if}
{#if o.kind === 'shop' && ['paid', 'shipped', 'completed'].includes(o.status) && !o.stock_held}
	<p class="ad-box ad-warn" role="alert">Payment is confirmed, but stock could not be allocated automatically. Resolve inventory before fulfilling this order.</p>
{/if}
<div class="ad-cols ad-cols--wide">
	<div>
		<div class="ad-box">
			<table class="ad-table">
				<tbody>
					{#each data.items as i}<tr><td>{i.title}{i.colour || i.size ? `, ${[i.colour, i.size].filter(Boolean).join(', ')}` : ''}<br /><small class="ad-quiet">{i.sku || ''}</small></td><td class="num">{i.quantity} × {m(i.unit_price)}</td><td class="num">{m(i.unit_price * i.quantity)}</td></tr>{/each}
					{#if o.kind === 'shop'}
						<tr><td colspan="2">Subtotal</td><td class="num">{m(o.subtotal)}</td></tr>
						{#if o.discount_amount}<tr><td colspan="2">Discount ({o.discount_code})</td><td class="num">−{m(o.discount_amount)}</td></tr>{/if}
						<tr><td colspan="2">{o.shipping_method || 'Delivery'}</td><td class="num">{o.shipping ? m(o.shipping) : 'Free'}</td></tr>
					{/if}
					<tr><td colspan="2"><b>Total</b></td><td class="num"><b>{m(o.total)}</b></td></tr>
				</tbody>
			</table>
			{#if o.note}<p style="margin-top:12px"><b>Customer's note:</b> {o.note}</p>{/if}
		</div>
		{#if o.status === 'paid' && o.kind === 'shop'}
			<form class="ad-box ad-form" method="POST" action="?/ship" use:enhance>
				<h2>Send the order</h2>
				<label class="ad-field"><span>Tracking number or link (optional)</span><input name="tracking" /></label>
				<label class="ad-check"><input type="checkbox" name="email" value="yes" checked /> Email the customer that it has shipped</label>
				<div><button class="ad-btn">Mark as shipped</button></div>
			</form>
		{/if}
		<div class="ad-box">
			<h2>History</h2>
			<ul class="ad-events">{#each data.events as e}<li class={e.kind === 'note' ? 'ad-note' : ''}><small class="ad-quiet">{when(e.created_at)}</small><br />{e.detail}</li>{/each}</ul>
			<form class="ad-form" method="POST" action="?/note" use:enhance style="margin-top:14px"><label class="ad-field"><span>Internal note</span><textarea name="note" style="min-height:60px"></textarea></label><div><button class="ad-btn ad-btn--line ad-btn--small">Add note</button></div></form>
		</div>
	</div>
	<div>
		<div class="ad-box">
			<h2>Customer</h2>
			<p><a href="mailto:{o.email}">{o.email}</a>{#if o.phone}<br />{o.phone}{/if}</p>
			{#if o.shipping_address}<h3>Delivery address</h3><p>{#each addr(o.shipping_address) as l}{l}<br />{/each}</p>{/if}
			{#if o.billing_address && JSON.stringify(o.billing_address) !== JSON.stringify(o.shipping_address)}<h3>Billing address</h3><p>{#each addr(o.billing_address) as l}{l}<br />{/each}</p>{/if}
			{#if data.request}<p>Bespoke request <a href="/admin/bespoke/{data.request.id}">{data.request.ref}</a></p>{/if}
		</div>
		<div class="ad-box">
			<h2>Payment</h2>
			{#if o.status === 'pending' && o.payment_provider === 'whatsapp'}
				<p class="ad-box ad-warn">Customer chose {o.shipping_address?.country === 'EG' ? 'InstaPay' : 'bank transfer'} via WhatsApp. Send the payment instructions in the chat and confirm payment here only after verifying the funds arrived.</p>
				<form method="POST" action="?/whatsappPaid" use:enhance><button class="ad-btn">Confirm WhatsApp payment received</button></form>
			{/if}
			<dl class="ad-dl">
				<dt>Placed</dt><dd>{when(o.created_at)}</dd>
				{#if o.paid_at}<dt>Paid</dt><dd>{when(o.paid_at)}</dd>{/if}
				{#if o.payment_provider}<dt>Provider</dt><dd>{o.payment_provider}</dd>{/if}
				{#if o.payment_id}<dt>Payment</dt><dd><code>{o.payment_id}</code></dd>{/if}
				{#if o.tracking}<dt>Tracking</dt><dd>{o.tracking}</dd>{/if}
			</dl>
			<p class="ad-quiet" style="margin-top:10px">Issue a refund through the original payment method first, then mark the full refund here. Partial refunds are not supported.</p>
		</div>
		<div class="ad-box ad-form">
			<h2>Change</h2>
			{#if ['paid', 'shipped'].includes(o.status)}<form method="POST" action="?/status" use:enhance><input type="hidden" name="to" value="completed" /><button class="ad-btn ad-btn--line ad-btn--small">Mark as completed</button></form>{/if}
			{#if ['pending', 'failed'].includes(o.status)}<form method="POST" action="?/status" use:enhance><input type="hidden" name="to" value="cancelled" /><button class="ad-btn ad-btn--line ad-btn--small">Cancel the order</button></form>{/if}
			{#if ['paid', 'shipped', 'completed'].includes(o.status)}
				<form method="POST" action="?/status" use:enhance class="ad-form"><input type="hidden" name="to" value="refunded" /><label class="ad-field"><span>Refund note</span><input name="note" /></label><div><button class="ad-btn ad-btn--line ad-btn--small">Mark as refunded</button></div></form>
				{#if o.kind === 'shop'}<form method="POST" action="?/resend" use:enhance><button class="ad-link">Send the confirmation again</button></form>{/if}
			{/if}
			{#if o.status === 'pending' && o.payment_provider !== 'whatsapp'}<p class="ad-quiet">Payment link for the customer: <code style="word-break:break-all">{page.url.origin}/order/{o.number}?key={o.access_key}</code></p>{/if}
		</div>
	</div>
</div>
