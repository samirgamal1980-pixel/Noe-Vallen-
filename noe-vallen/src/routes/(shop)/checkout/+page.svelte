<script>
	import { page } from '$app/state';
	import Media from '$lib/components/Media.svelte';
	import { money } from '$lib/util.js';
	import { COUNTRIES } from '$lib/countries.js';

	let { data, form } = $props();
	const site = $derived(page.data.site);
	const m = (c) => money(c, site.currency, site.locale);
	const start = () => form?.v || data.prefill;
	const init = start();
	const one = () => (data.countries.length === 1 ? data.countries[0][0] : '');
	let country = $state(init.country || one());
	let shipping = $state(init.shipping || '');
	let same = $state(init.billing_same ?? true);
	let sending = $state(false);
	const rates = $derived(
		data.rates
			.filter((r) => !r.countries?.length || r.countries.includes(country))
			.map((r) => ({ ...r, cost: r.free_over != null && data.bag.subtotal >= r.free_over ? 0 : r.price }))
	);
	$effect(() => {
		if (rates.length && !rates.some((r) => r.id === shipping)) shipping = rates[0].id;
	});
	const rate = $derived(rates.find((r) => r.id === shipping));
	const total = $derived(data.bag.subtotal + (rate?.cost || 0));
	const bad = (k) => form?.field === k;
</script>

<svelte:head><title>Checkout | {site.wordmark}</title></svelte:head>

<div class="wrap">
	{#if !data.bag.count}
		<div class="empty"><h1 class="d1">Your bag is empty.</h1><a class="btn" href="/collections/new-arrivals">See what is new</a></div>
	{:else}
		<form class="checkout" method="POST" novalidate onsubmit={() => (sending = true)}>
			<div>
				<h1 class="d1" style="margin-block-end:clamp(28px,4vw,50px)">Checkout</h1>
				{#if !data.ready && !data.whatsappReady}<p class="notice notice--err">Payments are not connected yet, so orders cannot be placed. (Shop owner: set PAYMENT_PROVIDER and its key, or configure WhatsApp checkout, as described in the launch guide.)</p>{/if}
				{#if form?.message}<p class="notice notice--err" role="alert">{form.message}</p>{/if}
				<section>
					<fieldset>
						<legend>Contact</legend>
						<div class="field"><label for="co-email">Email address</label><input id="co-email" name="email" type="email" autocomplete="email" required value={init.email || ''} aria-invalid={bad('email')} /></div>
						<div class="field"><label for="co-phone">Phone number <span class="opt">(optional, for the courier)</span></label><input id="co-phone" name="phone" type="tel" autocomplete="tel" value={init.phone || ''} /></div>
						{#if !page.data.user}<p class="small quiet">Have an account? <a class="link" href="/account/login?next=/checkout">Sign in</a> to keep this order with your others.</p>{/if}
					</fieldset>
				</section>
				<section>
					<fieldset>
						<legend>Delivery address</legend>
						<div class="field"><label for="co-name">Full name</label><input id="co-name" name="name" autocomplete="name" required value={init.name || ''} aria-invalid={bad('name')} /></div>
						<div class="field"><label for="co-line1">Street and house number</label><input id="co-line1" name="line1" autocomplete="address-line1" required value={init.line1 || ''} aria-invalid={bad('line1')} /></div>
						<div class="field"><label for="co-line2">Apartment, floor <span class="opt">(optional)</span></label><input id="co-line2" name="line2" autocomplete="address-line2" value={init.line2 || ''} /></div>
						<div class="grid2">
							<div class="field"><label for="co-postcode">Postcode</label><input id="co-postcode" name="postcode" autocomplete="postal-code" required value={init.postcode || ''} aria-invalid={bad('postcode')} /></div>
							<div class="field"><label for="co-city">Town or city</label><input id="co-city" name="city" autocomplete="address-level2" required value={init.city || ''} aria-invalid={bad('city')} /></div>
							<div class="field"><label for="co-region">Region or state <span class="opt">(optional)</span></label><input id="co-region" name="region" autocomplete="address-level1" value={init.region || ''} /></div>
							<div class="field">
								<label for="co-country">Country</label>
								<select id="co-country" name="country" autocomplete="country" required bind:value={country} aria-invalid={bad('country')}>
									<option value="">Choose a country</option>
									{#each data.countries as [c, n]}<option value={c}>{n}</option>{/each}
								</select>
							</div>
						</div>
						<label class="check"><input type="checkbox" bind:checked={same} /><span>The billing address is the same</span></label>
						<input type="hidden" name="billing_same" value={same ? 'yes' : 'no'} />
					</fieldset>
				</section>
				{#if !same}
					<section>
						<fieldset>
							<legend>Billing address</legend>
							<div class="field"><label for="b-name">Full name</label><input id="b-name" name="b_name" autocomplete="billing name" aria-invalid={bad('b_name')} /></div>
							<div class="field"><label for="b-line1">Street and house number</label><input id="b-line1" name="b_line1" autocomplete="billing address-line1" /></div>
							<div class="field"><label for="b-line2">Apartment, floor <span class="opt">(optional)</span></label><input id="b-line2" name="b_line2" autocomplete="billing address-line2" /></div>
							<div class="grid2">
								<div class="field"><label for="b-postcode">Postcode</label><input id="b-postcode" name="b_postcode" autocomplete="billing postal-code" /></div>
								<div class="field"><label for="b-city">Town or city</label><input id="b-city" name="b_city" autocomplete="billing address-level2" /></div>
								<div class="field"><label for="b-country">Country</label><select id="b-country" name="b_country" autocomplete="billing country"><option value="">Choose a country</option>{#each COUNTRIES as [c, n]}<option value={c}>{n}</option>{/each}</select></div>
							</div>
						</fieldset>
					</section>
				{/if}
				<section>
					<fieldset>
						<legend>Delivery</legend>
						{#if !country}<p class="small quiet">Choose a country to see the delivery options.</p>
						{:else if !rates.length}<p class="err">We do not deliver to this country yet.</p>
						{:else}
							<div class="rates">
								{#each rates as r}
									<label class="rate"><span style="display:flex;align-items:center"><input type="radio" name="shipping" value={r.id} bind:group={shipping} /><span>{r.name}{#if r.note}<br /><span class="small quiet">{r.note}</span>{/if}</span></span><span>{r.cost ? m(r.cost) : 'Free'}</span></label>
								{/each}
							</div>
						{/if}
						<div class="field"><label for="co-note">A note about your order <span class="opt">(optional)</span></label><textarea id="co-note" name="note" maxlength="1000" style="min-height:80px"></textarea></div>
					</fieldset>
				</section>
				<section style="display:grid;gap:14px">
					<label class="check"><input type="checkbox" name="letters" value="yes" /><span>Send me the letters: new collections and stories. You confirm by email first.</span></label>
					<label class="check"><input type="checkbox" name="terms" value="yes" required aria-invalid={bad('terms')} /><span>I accept the <a class="link" href="/terms-conditions" target="_blank">terms and conditions</a> and have read the <a class="link" href="/privacy-policy" target="_blank">privacy policy</a>.</span></label>
					{#if data.ready}<button class={['btn btn--full', sending && 'is-busy']} type="submit" name="method" value="provider" disabled={!rates.length}><span>Continue to payment, {m(total)}</span></button>{/if}
					{#if data.whatsappReady}<button class={['btn btn--full', sending && 'is-busy']} type="submit" name="method" value="whatsapp" disabled={!rates.length}><span>Instapay via WhatsApp</span></button>{/if}
					{#if data.ready}<p class="micro quiet">You pay on our payment provider's secure page. Card details go straight to the provider; this site never sees or stores them.</p>{/if}
					{#if data.whatsappReady}<p class="micro quiet">Your order will be saved as awaiting payment. WhatsApp will open with your order details; tap Send to share them, and we’ll reply with Instapay instructions. Payment is confirmed after we receive it.</p>{/if}
				</section>
			</div>
			<aside class="summary" aria-label="Your order">
				<h2 class="d3">Your order</h2>
				<ul>
					{#each data.bag.lines as l (l.key)}
						<li class="line">
							<Media media={l.image} ratio="r34" sizes="72px" alt={l.title} max={540} />
							<div class="line__b"><div class="line__row" style="align-items:flex-start"><span>{l.title}{l.qty > 1 ? ` × ${l.qty}` : ''}<br /><span class="small quiet">{[l.colour, l.size].filter(Boolean).join(', ')}</span></span><span class="price">{m(l.total)}</span></div>{#if l.problem}<p class="err">{l.problem}</p>{/if}</div>
						</li>
					{/each}
				</ul>
				<p class="sum small"><span>Subtotal</span><span>{m(data.bag.subtotal)}</span></p>
				<p class="sum small"><span>Delivery</span><span>{rate ? (rate.cost ? m(rate.cost) : 'Free') : '–'}</span></p>
				<p class="sum"><span>Total</span><span class="price">{m(total)} {site.currency}</span></p>
				<a class="link small" href="/bag">Change the bag</a>
			</aside>
		</form>
	{/if}
</div>
