<script>
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import { replaceState } from '$app/navigation';
	import Icon from '$lib/components/Icon.svelte';
	import Img from '$lib/components/Img.svelte';
	import Crumbs from '$lib/components/Crumbs.svelte';
	import Dialog from '$lib/components/Dialog.svelte';
	import Price from '$lib/components/Price.svelte';
	import WishButton from '$lib/components/WishButton.svelte';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import SizeTables from '$lib/components/SizeTables.svelte';
	import RecentlyViewed from '$lib/sections/RecentlyViewed.svelte';
	import StorefrontSlot from '$lib/components/StorefrontSlot.svelte';
	import { storefrontSlotVisible } from '$lib/storefront-layouts.js';
	import { ui, seen, addToBag, openPanel } from '$lib/state.svelte.js';
	import { slugify, isEmail, date } from '$lib/util.js';

	let { data, form } = $props();
	const p = $derived(data.product);
	const low = $derived(Number(page.data.site?.low_stock) || 3);

	const find = (c, s) => data.variants.find((v) => (!c || slugify(v.colour) === c) && (!s || v.size === s));
	function initial() {
		const want = data.colours.some((c) => c.slug === data.pick) ? data.pick : '';
		const v = data.variants.find((x) => x.stock > 0 && (!want || slugify(x.colour) === want)) || data.variants.find((x) => !want || slugify(x.colour) === want) || data.variants[0];
		return { colour: want || (v ? slugify(v.colour) : ''), size: v?.size || '' };
	}
	let sel = $state(initial());
	let qty = $state(1);
	let busy = $state(false);
	let added = $state(false);
	let err = $state('');
	let zoom = $state(null);
	let zoomOpen = $state(false);
	let pos = $state(0);
	let gallery = $state();
	let notify = $state({ email: '', msg: '' });

	const current = $derived(find(sel.colour, sel.size));
	const ok = $derived(!!current && current.stock > 0);
	const colourName = $derived(data.colours.find((c) => c.slug === sel.colour)?.label || '');
	const shown = $derived.by(() => {
		const mine = data.images.filter((m) => m.colour && slugify(m.colour) === sel.colour);
		const any = data.images.filter((m) => !m.colour);
		const list = data.colours.length ? [...mine, ...any] : data.images;
		return list.length ? list : data.images;
	});
	const stockText = $derived(!current ? 'Choose a size.' : current.stock <= 0 ? 'This size is sold out.' : current.stock <= low ? `${current.stock} left in this size` : 'In stock');
	const sizeOut = (s) => {
		const v = find(sel.colour, s);
		return !v || v.stock <= 0;
	};

	onMount(() => seen.add(p.id));

	async function pickColour(slug) {
		sel.colour = slug;
		if (sizeOut(sel.size)) sel.size = data.variants.find((v) => slugify(v.colour) === slug && v.stock > 0)?.size || sel.size;
		const u = new URL(page.url);
		u.searchParams.set('colour', slug);
		replaceState(u, page.state);
		pos = 0;
		await tick();
		if (gallery) gallery.scrollLeft = 0;
	}
	async function add(e) {
		e.preventDefault();
		err = '';
		if (data.variants.length && !current) return (err = 'Choose a size first.');
		busy = true;
		try {
			await addToBag(current.id, qty);
			added = true;
			setTimeout(() => (added = false), 1800);
		} catch (x) {
			err = x.message;
		}
		busy = false;
	}
	function scrolled() {
		pos = Math.round(Math.abs(gallery.scrollLeft) / gallery.clientWidth);
	}
	function galleryKey(e) {
		if (innerWidth < 960 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
			e.preventDefault();
			gallery.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * gallery.clientWidth, behavior: 'smooth' });
		}
	}
	function openZoom(m) {
		zoom = m;
		zoomOpen = true;
	}
</script>

<svelte:head>
	<title>{data.seo.title} | {page.data.site.wordmark}</title>
	{@html `<script type="application/ld+json">${JSON.stringify(data.ld).replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<div class="wrap" style="padding-block:14px 8px"><Crumbs trail={data.trail} /></div>
{#if p.status !== 'active'}<div class="wrap"><p class="notice">This piece is a {p.status} and only the team can see it.</p></div>{/if}

<div class="pdp">
	<div style="min-width:0">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<ul class="gallery" tabindex="0" aria-label="Photographs of {p.title}" bind:this={gallery} onscroll={scrolled} onkeydown={galleryKey}>
			{#each shown as m, i (m.id)}
				<li><button type="button" aria-label="Enlarge photograph: {m.alt || p.title}" onclick={() => openZoom(m)}><span class="media r34"><Img media={m} sizes={i === 0 ? '(min-width: 960px) 60vw, 100vw' : '(min-width: 960px) 30vw, 100vw'} eager={i === 0} alt={m.alt || p.title} /></span></button></li>
			{:else}
				<li><span class="media r34"></span></li>
			{/each}
		</ul>
		<div class="gallery-pos" aria-hidden="true">{#if shown.length > 1}{#each shown as _, i}<i class={{ 'is-on': i === pos }}></i>{/each}{/if}</div>
	</div>
	<div class="buy">
		<div style="display:grid;gap:8px">
			<h1 class="d2">{p.title}</h1>
			<p class="lede"><Price price={current?.price ?? p.price} compare={p.compare_at} /></p>
		</div>
		{#if p.summary}<div class="rte"><p>{p.summary}</p></div>{/if}
		<form class="pform" novalidate onsubmit={add} method="POST" action="/bag?/add">
			<input type="hidden" name="id" value={current?.id || ''} />
			<div style="display:grid;gap:22px">
				{#if data.colours.length}
					<fieldset>
						<legend class="vh">Colour</legend>
						<p class="opt__head"><span>Colour: <span>{colourName}</span></span></p>
						<div class="swatches">
							{#each data.colours as c}
								<label class="swatch"><input type="radio" name="colour" value={c.slug} checked={c.slug === sel.colour} aria-label={c.label} onchange={() => pickColour(c.slug)} /><i style="--c:{c.hex}"></i></label>
							{/each}
						</div>
					</fieldset>
				{/if}
				{#if data.sizes.length}
					<fieldset>
						<legend class="vh">Size</legend>
						<p class="opt__head"><span>Size: <span>{sel.size}</span></span><button class="link small" type="button" aria-haspopup="dialog" onclick={() => openPanel('sizeGuide')}>Size guide</button></p>
						<div class="sizes">
							{#each data.sizes as s}
								<label class="tile"><input type="radio" name="size" value={s} bind:group={sel.size} /><span class={{ 'is-out': sizeOut(s) }}>{s}</span></label>
							{/each}
						</div>
					</fieldset>
				{/if}
				<div class="buy__row">
					<div class="qty">
						<button type="button" aria-label="One less" onclick={() => (qty = Math.max(1, qty - 1))}><Icon name="minus" /></button>
						<input type="number" name="qty" bind:value={qty} min="1" inputmode="numeric" aria-label="Quantity" />
						<button type="button" aria-label="One more" onclick={() => (qty = qty + 1)}><Icon name="plus" /></button>
					</div>
					<button class={['btn', busy && 'is-busy']} type="submit" disabled={!ok}><span>{!ok ? 'Sold out' : added ? 'Added' : 'Add to bag'}</span></button>
					<WishButton id={p.id} title={p.title} class="buy__wish" />
				</div>
				<p class="err" role="alert" hidden={!err}>{err}</p>
				<p class="small">{stockText}</p>
			</div>
		</form>
		{#if current && !ok}
			<form
				method="POST"
				action="/forms/notify"
				novalidate
				use:enhance={({ formData, cancel }) => {
					if (!isEmail(formData.get('email'))) {
						notify.msg = 'Enter an email address, for example name@example.com.';
						return cancel();
					}
					return async ({ result }) => {
						notify.msg = result.type === 'success' ? 'Thank you. We will write to you if this size returns.' : result.data?.message || 'Something went wrong. Try again.';
						if (result.type === 'success') notify.email = '';
					};
				}}
			>
				<input type="hidden" name="variant" value={current.id} />
				<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" />
				<div class="field"><label for="notify-email">Email me when this size is back</label><input id="notify-email" type="email" name="email" required autocomplete="email" placeholder="Email address" bind:value={notify.email} /></div>
				<button class="link cta" type="submit" style="margin-block-start:14px">Request an email</button>
				<p class="small" role="status">{notify.msg}</p>
			</form>
		{/if}
		{#if p.is_demo && page.data.site.demo_on}<p class="note">Demo product. The name, price, stock, materials and images are placeholders.</p>{/if}
		<div class="acc">
			<details open>
				<summary><h2 style="font:inherit">Product details</h2><Icon name="plus" /></summary>
				<div class="acc__body rte" style="font-size:15px">{@html p.description}{#if p.details.length}<ul>{#each p.details as d}<li>{d}</li>{/each}</ul>{/if}</div>
			</details>
			{#if p.attributes?.material?.length || p.care}
				<details><summary><h2 style="font:inherit">Materials and care</h2><Icon name="plus" /></summary><div class="acc__body">{#if p.attributes?.material?.length}<p>{[].concat(p.attributes.material).join(', ')}</p>{/if}{#if p.care}<p>{p.care}</p>{/if}</div></details>
			{/if}
			<details>
				<summary><h2 style="font:inherit">Size and fit</h2><Icon name="plus" /></summary>
				<div class="acc__body">
					{#if p.fit_note}<p>{p.fit_note}</p>{/if}
					{#if p.attributes?.fit?.length || p.attributes?.length?.length}
						<dl class="specs">
							{#if p.attributes?.fit?.length}<dt>Fit</dt><dd>{[].concat(p.attributes.fit).join(', ')}</dd>{/if}
							{#if p.attributes?.length?.length}<dt>Length</dt><dd>{[].concat(p.attributes.length).join(', ')}</dd>{/if}
						</dl>
					{/if}
					<button class="link" type="button" aria-haspopup="dialog" onclick={() => openPanel('sizeGuide')}>Size guide</button>
				</div>
			</details>
			<details>
				<summary><h2 style="font:inherit">Shipping and returns</h2><Icon name="plus" /></summary>
				<div class="acc__body rte" style="font-size:15px"><p>{page.data.site.delivery_note}</p><p><a href="/shipping-delivery">Shipping and delivery</a></p><p><a href="/returns-exchanges">Returns and exchanges</a></p></div>
			</details>
		</div>
	</div>
</div>

<Dialog bind:open={ui.sizeGuide} class="sheet" label="Size guide" id="size-guide">
	<button class="icon-btn sheet__close" type="button" aria-label="Close" onclick={() => (ui.sizeGuide = false)}><Icon name="close" /></button>
	<h2 class="d2" style="margin-block-end:24px">Size guide</h2>
	<SizeTables guide={data.dept} only />
</Dialog>
<Dialog bind:open={zoomOpen} class="zoom" label="Enlarge photograph" id="zoom">
	<button class="icon-btn zoom__close" type="button" aria-label="Close" onclick={() => (zoomOpen = false)}><Icon name="close" /></button>
	{#if zoom}<button type="button" style="display:block;cursor:zoom-out" onclick={() => (zoomOpen = false)}><Img media={zoom} sizes="1500px" eager alt={zoom.alt || p.title} /></button>{/if}
</Dialog>

<StorefrontSlot slot="product" />
{#if storefrontSlotVisible(page.data.storefrontLayout, 'look') && data.look.length}
	<div class="s--beige"><div class="s--tight wrap"><h2 class="d1" style="margin-block-end:36px">Complete the Look</h2><ul class="grid">{#each data.look as c (c.id)}<li><ProductCard card={c} /></li>{/each}</ul></div></div>
{/if}
<StorefrontSlot slot="look" />

{#if storefrontSlotVisible(page.data.storefrontLayout, 'reviews')}
<div class="s--tight wrap" id="reviews">
	<h2 class="d1" style="margin-block-end:28px">Reviews</h2>
	{#if data.reviews.length}
		<p style="margin-block-end:20px"><span class="stars" style="--r:{data.rating.toFixed(1)}" aria-hidden="true"></span> {data.rating.toFixed(1)} out of 5, from {data.reviews.length} verified {data.reviews.length === 1 ? 'buyer' : 'buyers'}</p>
		<ul class="reviews">
			{#each data.reviews as r}
				<li class="review">
					<p><span class="stars" style="--r:{r.rating}" role="img" aria-label="{r.rating} out of 5"></span></p>
					{#if r.title}<p><b style="font-weight:550">{r.title}</b></p>{/if}
					<p>{r.body}</p>
					<p class="small quiet">{r.author_name}, verified buyer, {date(r.created_at)}</p>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="quiet">No reviews yet. Reviews come from customers who bought this piece.</p>
	{/if}
	{#if form?.reviewed}
		<p class="note" style="margin-block-start:24px">Thank you. Your review appears here once our team has read it.</p>
	{:else if data.canReview}
		<form class="form" method="POST" action="?/review" use:enhance style="margin-block-start:32px">
			<h3 class="d3">Write a review</h3>
			<fieldset>
				<legend class="small" style="margin-block-end:6px">Your rating</legend>
				<div class="rating">
					{#each [5, 4, 3, 2, 1] as n}<input type="radio" id="r{n}" name="rating" value={n} /><label for="r{n}" aria-label="{n} out of 5">★</label>{/each}
				</div>
			</fieldset>
			<div class="field"><label for="rv-title">Title <span class="opt">(optional)</span></label><input id="rv-title" name="title" maxlength="120" /></div>
			<div class="field"><label for="rv-body">Your review</label><textarea id="rv-body" name="body" required maxlength="4000"></textarea></div>
			{#if form?.review}<p class="err" role="alert">{form.review}</p>{/if}
			<div><button class="btn" type="submit">Send review</button></div>
		</form>
	{:else if data.reviewed}
		<p class="small quiet" style="margin-block-start:20px">You have reviewed this piece. Thank you.</p>
	{/if}
</div>
{/if}
<StorefrontSlot slot="reviews" />

{#if storefrontSlotVisible(page.data.storefrontLayout, 'related') && data.related.length}
	<div class="s--tight wrap"><h2 class="d1" style="margin-block-end:36px">You May Also Like</h2><ul class="grid">{#each data.related as c (c.id)}<li><ProductCard card={c} /></li>{/each}</ul></div>
{/if}
<StorefrontSlot slot="related" />
{#if storefrontSlotVisible(page.data.storefrontLayout, 'recent')}<RecentlyViewed current={p.id} />{/if}
<StorefrontSlot slot="recent" />
