<script>
	import Icon from './Icon.svelte';
	import Media from './Media.svelte';
	import { money } from '$lib/util.js';
	import { bagCall } from '$lib/state.svelte.js';
	import { page } from '$app/state';

	let { lines } = $props();
	let busy = $state({});
	let errors = $state({});
	const cur = $derived(page.data.site?.currency || 'EUR');
	const loc = $derived(page.data.site?.locale || 'en-IE');

	async function set(l, qty) {
		busy[l.key] = true;
		errors[l.key] = '';
		try {
			await bagCall({ op: 'set', id: l.key, qty: Math.max(0, qty) });
		} catch (e) {
			errors[l.key] = e.message;
		}
		busy[l.key] = false;
	}
</script>

{#each lines as l (l.key)}
	<li class="line" style:opacity={busy[l.key] ? 0.45 : 1}>
		<a href={l.url} tabindex="-1" aria-hidden="true"><Media media={l.image} ratio="r34" sizes="150px" alt={l.title} max={540} /></a>
		<div class="line__b">
			<div>
				<div class="line__row" style="align-items:flex-start"><a href={l.url}>{l.title}</a><span class="price">{money(l.total, cur, loc)}</span></div>
				{#if l.colour || l.size}<p class="small quiet">{#if l.colour}Colour: {l.colour}{/if}{#if l.colour && l.size}<br />{/if}{#if l.size}Size: {l.size}{/if}</p>{/if}
				{#if l.qty > 1}<p class="small quiet">{money(l.unit, cur, loc)} each</p>{/if}
			</div>
			<div class="line__row">
				<div class="qty">
					<button type="button" aria-label="One less of {l.title}" onclick={() => set(l, l.qty - 1)}><Icon name="minus" /></button>
					<input type="number" value={l.qty} min="0" max={l.stock > 0 ? l.stock : undefined} inputmode="numeric" aria-label="Quantity of {l.title}" onchange={(e) => set(l, +e.currentTarget.value || 0)} />
					<button type="button" aria-label="One more of {l.title}" onclick={() => set(l, l.qty + 1)}><Icon name="plus" /></button>
				</div>
				<button class="line__rm" type="button" onclick={() => set(l, 0)}>Remove</button>
			</div>
			{#if errors[l.key] || l.problem}<p class="err" role="alert">{errors[l.key] || l.problem}</p>{/if}
		</div>
	</li>
{/each}
