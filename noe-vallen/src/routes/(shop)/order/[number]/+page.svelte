<script>
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { money, date, countryName } from '$lib/util.js';
	let { data, form } = $props();
	const o = $derived(data.order);
	const m = (c) => money(c, o.currency, page.data.site?.locale);
	const HEAD = {
		pending: 'Waiting for your payment',
		paid: 'Thank you for your order',
		shipped: 'Your order is on its way',
		completed: 'Thank you',
		cancelled: 'This order was cancelled',
		refunded: 'This order was refunded',
		failed: 'The payment did not go through'
	};
	let tries = 0;
	onMount(() => {
		// back from the payment page: the provider may need a moment to confirm
		if (o.status !== 'pending' || !o.started) return;
		const t = setInterval(() => {
			if (++tries > 12 || data.order.status !== 'pending') return clearInterval(t);
			invalidateAll();
		}, 5000);
		return () => clearInterval(t);
	});
	const addr = (a) => (a ? [a.name, a.line1, a.line2, [a.postcode, a.city].filter(Boolean).join(' '), a.region, a.country ? countryName(a.country) : ''].filter(Boolean) : []);
</script>

<svelte:head><title>Order {o.number} | {data.wordmark}</title></svelte:head>

<div class="wrap pagewrap">
	<header style="display:grid;gap:14px">
		<p class="small quiet">{o.kind === 'bespoke' ? `Bespoke payment ${o.number}${data.request ? ` for ${data.request.ref}` : ''}` : `Order ${o.number}`}, {date(o.created_at)}</p>
		<h1 class="d1">{HEAD[o.status] || 'Your order'}</h1>
		{#if o.status === 'pending'}
			{#if o.started && !data.problem}<p class="lede measure">If you have just paid, we are confirming it with the payment provider. This page updates by itself.</p>{/if}
			{#if data.problem}<p class="notice notice--err">The payment page could not be opened. Try again below.</p>{/if}
		{:else if o.status === 'paid'}
			<p class="lede measure">A confirmation is on its way to {o.email}. We will email you again when your order ships.</p>
		{:else if o.status === 'shipped' && o.tracking}
			<p class="lede measure">Tracking: <b style="font-weight:550">{o.tracking}</b></p>
		{/if}
	</header>
	{#if o.status === 'pending'}
		{#if o.kind !== 'shop' || o.payment_provider !== 'whatsapp'}
		<form method="POST" action="?/pay&key={data.key}" style="display:grid;gap:12px;max-width:420px">
			{#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
			{#if data.ready}
				<button class="btn" type="submit"><span>Pay {m(o.total)} securely</span></button>
				<p class="micro quiet">You pay on our payment provider's page. Card details never reach this site.</p>
			{:else}
				<p class="notice">Online payment is not available yet. We will contact you about this payment.</p>
			{/if}
		</form>
		{:else}
			<p class="lede measure">Your order is saved. Please continue the WhatsApp chat to receive {o.shipping_address?.country === 'EG' ? 'InstaPay' : 'bank transfer'} instructions.</p>
		{/if}
	{/if}
	<div class="ordergrid">
		<div>
			<table class="rows">
				<thead><tr><th>Item</th><th style="text-align:end">Amount</th></tr></thead>
				<tbody>
					{#each data.items as i}
						<tr><td>{i.title}{i.colour || i.size ? `, ${[i.colour, i.size].filter(Boolean).join(', ')}` : ''}{i.qty > 1 ? ` × ${i.qty}` : ''}</td><td style="text-align:end">{m(i.total)}</td></tr>
					{/each}
					{#if o.kind === 'shop'}
						<tr><td>Subtotal</td><td style="text-align:end">{m(o.subtotal)}</td></tr>
						{#if o.discount_amount}<tr><td>Discount ({o.discount_code})</td><td style="text-align:end">−{m(o.discount_amount)}</td></tr>{/if}
						<tr><td>{o.shipping_method || 'Delivery'}</td><td style="text-align:end">{o.shipping ? m(o.shipping) : 'Free'}</td></tr>
					{/if}
					<tr><td><b style="font-weight:550">Total</b></td><td style="text-align:end"><b style="font-weight:550">{m(o.total)}</b></td></tr>
				</tbody>
			</table>
		</div>
		{#if o.shipping_address}
			<div style="display:grid;gap:24px;align-content:start">
				<div><h2 class="d3" style="margin-block-end:8px">Delivery address</h2><address class="addr">{#each addr(o.shipping_address) as l}{l}<br />{/each}</address></div>
				<p class="small quiet">Questions about this order? <a class="link" href="/contact">Write to us</a> with the number {o.number}.</p>
			</div>
		{/if}
	</div>
</div>
