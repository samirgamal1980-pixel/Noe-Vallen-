<script>
	import Icon from './Icon.svelte';
	import Img from './Img.svelte';
	import Price from './Price.svelte';
	import WishButton from './WishButton.svelte';
	import { addToBag, toast } from '$lib/state.svelte.js';

	let { card, sizes = '(min-width: 1380px) 23vw, (min-width: 900px) 31vw, 48vw', heading = 'h3', extra = undefined } = $props();

	const first = () => card.colours[0]?.slug || '';
	let colour = $state(first());
	let open = $state(false);
	let busy = $state(false);
	let quickEl = $state();
	const current = $derived(card.colours.find((c) => c.slug === colour));
	const image = $derived(current?.image || card.image);
	const url = $derived(current && card.colours.length > 1 ? current.url : card.url);

	function toggle(on) {
		open = on ?? !open;
		if (open) requestAnimationFrame(() => quickEl?.querySelector('ul:not([hidden]) button:not(:disabled)')?.focus({ preventScroll: true }));
	}
	async function add(id) {
		busy = true;
		try {
			await addToBag(id);
			open = false;
		} catch (e) {
			toast(e.message);
		}
		busy = false;
	}
	export function quick() {
		const all = card.groups.find((g) => !g.slug || g.slug === colour)?.items.filter((i) => i.ok) || [];
		if (all.length === 1) add(all[0].id);
		else toggle(true);
	}
</script>

<div class="card" data-id={card.id}>
	<div class="card__media">
		<a href={url} tabindex="-1" aria-hidden="true">
			<span class="media r34">
				{#key image?.path}<Img media={image} {sizes} alt={card.title + (current && card.colours.length > 1 ? ', ' + (current.label || current.name) : '')} max={960} />{/key}
				{#if card.image2 && colour === (card.colours[0]?.slug || '')}<Img media={card.image2} {sizes} alt="{card.title}, another view" max={960} />{/if}
			</span>
		</a>
		{#if !card.in_stock}<span class="soldout">Sold out</span>{/if}
		<WishButton id={card.id} title={card.title} class="card__wish" />
		{#if card.quick}
			<button class="icon-btn card__plus" type="button" aria-expanded={open} aria-label="Quick add {card.title}" onclick={() => toggle()}><Icon name="plus" /></button>
			<div class={['quick', open && 'is-open']} bind:this={quickEl}>
				<p>Add a size to your bag</p>
				{#each card.groups as g}
					<ul hidden={!!g.slug && g.slug !== colour}>
						{#each g.items as v}
							<li><button type="button" data-variant={v.id} disabled={!v.ok || busy} onclick={() => add(v.id)}>{v.label}</button></li>
						{/each}
					</ul>
				{/each}
			</div>
		{/if}
	</div>
	<div class="card__info">
		<div class="card__row">
			<svelte:element this={heading} style="font:inherit"><a href={url} data-link>{card.title}</a></svelte:element>
			<Price price={card.price} compare={card.compare_at} from={card.from} />
		</div>
		{#if card.colours.length > 1}
			<div class="dots" role="group" aria-label="Colours">
				{#each card.colours as c}
					<button class="dot" type="button" aria-pressed={c.slug === colour} aria-label={c.label || c.name} style="--c:{c.hex}" onclick={() => (colour = c.slug)}><i></i></button>
				{/each}
			</div>
		{:else if card.colours.length}
			<p class="micro quiet">{card.colours[0].label || card.colours[0].name}</p>
		{/if}
		{@render extra?.(card, quick)}
	</div>
</div>
