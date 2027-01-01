<script>
	import { page } from '$app/state';
	import Media from '$lib/components/Media.svelte';
	import { convertMinor, convertedLineSubtotal } from '$lib/currency.js';
	import { discountAmount } from '$lib/discounts.js';
	import { money } from '$lib/util.js';

	let { data, form } = $props();
	const site = $derived(page.data.site);
	const convert = (c) => convertMinor(c, site.baseCurrency, site.currency, site.exchangeRates);
	const m = (c) => money(convert(c), site.currency, site.locale);
	const start = () => form?.v || data.prefill;
	const init = start();
	const footerCountry = () => data.countries.find(([code]) => code === page.data.region)?.[0] || '';
	const one = () => (data.countries.length === 1 ? data.countries[0][0] : '');
	const initialCountry = () => form?.v ? form.v.country : footerCountry() || init.country || one();
	const initialBillingCountry = () => form?.v?.billing?.country ?? (footerCountry() || initialCountry());
	let country = $state(initialCountry());
	let billingCountry = $state(initialBillingCountry());
	let shipping = $state(init.shipping || '');
	let same = $state(init.billing_same ?? true);
	let sending = $state(false);
	let discountInput = $state(init.discount_code || '');
	let appliedDiscount = $state(null);
	let discountError = $state('');
	let applyingDiscount = $state(false);
	const rates = $derived(
		data.rates
			.filter((r) => !r.countries?.length || r.countries.includes(country))
			.map((r) => ({ ...r, cost: r.free_over != null && data.bag.subtotal >= r.free_over ? 0 : r.price }))
	);
	$effect(() => {
		if (rates.length && !rates.some((r) => r.id === shipping)) shipping = rates[0].id;
	});
	const rate = $derived(rates.find((r) => r.id === shipping));
	const subtotal = $derived(convertedLineSubtotal(data.bag.lines, site.baseCurrency, site.currency, site.exchangeRates));
	const discount = $derived(appliedDiscount ? discountAmount(subtotal, appliedDiscount.percent) : 0);
	const total = $derived(subtotal + convert(rate?.cost || 0) - discount);
	const bad = (k) => form?.field === k;

	async function applyDiscount() {
		if (applyingDiscount) return;
		discountError = '';
		appliedDiscount = null;
		applyingDiscount = true;
		try {
			const body = new FormData();
			body.set('code', discountInput);
			const response = await fetch('/api/discount', { method: 'POST', body });
			const result = await response.json();
			if (!response.ok) {
				discountError = result.message || 'Unable to apply this code.';
				return;
			}
			appliedDiscount = result;
			discountInput = result.code;
		} catch (cause) {
			console.error('Unable to apply discount:', cause);
			discountError = 'Unable to apply this code. Please try again.';
		} finally {
			applyingDiscount = false;
		}
	}

	function submit(event) {
		if (discountInput.trim() && !appliedDiscount) {
			event.preventDefault();
			discountError = 'Apply the discount code or clear the field before placing your order.';
			return;
		}
		sending = true;
	}
</script>

<svelte:head><title>Checkout | {site.wordmark}</title></svelte:head>

<div class="wrap">
	{#if !data.bag.count}
		<div class="empty"><h1 class="d1">Your bag is empty.</h1><a class="btn" href="/collections/new-arrivals">See what is new</a></div>
	{:else}
		<form class="checkout" method="POST" novalidate onsubmit={submit}>
			<div>
				<h1 class="d1" style="margin-block-end:clamp(28px,4vw,50px)">Checkout</h1>
				{#if !data.whatsappReady}<p class="notice notice--err">WhatsApp checkout is not available yet, so orders cannot be placed. (Shop owner: configure WHATSAPP_NUMBER as described in the launch guide.)</p>{/if}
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
							<div class="field field--country">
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
								<div class="field field--country"><label for="b-country">Country</label><select id="b-country" name="b_country" autocomplete="billing country" bind:value={billingCountry}><option value="">Choose a country</option>{#each data.countries as [c, n]}<option value={c}>{n}</option>{/each}</select></div>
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
				<section>
					<fieldset>
						<legend>Discount code</legend>
						<div class="field"><label for="co-discount">Code <span class="opt">(optional)</span></label><input id="co-discount" autocomplete="off" maxlength="32" disabled={applyingDiscount} bind:value={discountInput} oninput={() => { appliedDiscount = null; discountError = ''; }} /></div>
						<input type="hidden" name="discount_code" value={appliedDiscount?.code || ''} />
						<button class="btn btn--line" type="button" disabled={applyingDiscount || !discountInput.trim()} onclick={applyDiscount}>Apply code</button>
						{#if appliedDiscount}<p class="small">{appliedDiscount.percent}% discount applied to products.</p>{/if}
						{#if discountError}<p class="err" role="alert">{discountError}</p>{/if}
					</fieldset>
				</section>
				<section style="display:grid;gap:14px">
					<label class="check"><input type="checkbox" name="letters" value="yes" /><span>Send me the letters: new collections and stories. You confirm by email first.</span></label>
					<label class="check"><input type="checkbox" name="terms" value="yes" required aria-invalid={bad('terms')} /><span>I accept the <a class="link" href="/terms-conditions" target="_blank">terms and conditions</a> and have read the <a class="link" href="/privacy-policy" target="_blank">privacy policy</a>.</span></label>
					{#if site.currency !== site.baseCurrency}<p class="micro quiet">Converted from {site.baseCurrency} using exchange rates updated {site.exchangeRatesAsOf?.slice(0, 10)}. Your order and WhatsApp payment request will be in {site.currency}.</p>{/if}
					{#if data.whatsappReady}<button class={['btn btn--full', sending && 'is-busy']} type="submit" name="method" value="whatsapp" disabled={!rates.length || applyingDiscount}><span>{country === 'EG' ? 'InstaPay' : 'Bank transfer'} via WhatsApp</span></button>{/if}
					{#if data.whatsappReady}<p class="micro quiet">Your order will be saved as awaiting payment. WhatsApp will open with your order details; tap Send to share them, and we’ll reply with {country === 'EG' ? 'InstaPay' : 'bank transfer'} instructions. Payment is confirmed after we receive it.</p>{/if}
				</section>
			</div>
			<aside class="summary" aria-label="Your order">
				<h2 class="d3">Your order</h2>
				<ul>
					{#each data.bag.lines as l (l.key)}
						<li class="line">
							<Media media={l.image} ratio="r34" sizes="72px" alt={l.title} max={540} />
							<div class="line__b"><div class="line__row" style="align-items:flex-start"><span>{l.title}{l.qty > 1 ? ` × ${l.qty}` : ''}<br /><span class="small quiet">{[l.colour, l.size].filter(Boolean).join(', ')}</span></span><span class="price">{money(convert(l.unit) * l.qty, site.currency, site.locale)}</span></div>{#if l.problem}<p class="err">{l.problem}</p>{/if}</div>
						</li>
					{/each}
				</ul>
				<p class="sum small"><span>Subtotal</span><span>{money(subtotal, site.currency, site.locale)}</span></p>
				{#if appliedDiscount}<p class="sum small"><span>Discount ({appliedDiscount.code})</span><span>−{money(discount, site.currency, site.locale)}</span></p>{/if}
				<p class="sum small"><span>Delivery</span><span>{rate ? (rate.cost ? m(rate.cost) : 'Free') : '–'}</span></p>
				<p class="sum"><span>Total</span><span class="price">{money(total, site.currency, site.locale)} {site.currency}</span></p>
				<a class="link small" href="/bag">Change the bag</a>
			</aside>
		</form>
	{/if}
</div>
