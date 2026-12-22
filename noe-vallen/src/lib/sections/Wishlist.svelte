<script>
	import ProductCard from '$lib/components/ProductCard.svelte';
	import { wish, dropWish, fetchCards } from '$lib/state.svelte.js';
	let list = $state([]);
	let loaded = $state(false);
	$effect(() => {
		const ids = [...wish.ids];
		if (!wish.ready) return;
		fetchCards(ids).then((c) => {
			list = c;
			loaded = true;
		});
	});
</script>

<div>
	{#if loaded && list.length}
		<p class="lede measure" style="margin-block-end:clamp(30px,4vw,56px)">{wish.synced ? 'Saved to your account, on every device you sign in on.' : 'Saved in this browser.'}</p>
	{/if}
	<ul class="grid" style="padding-block-end:var(--gap)">
		{#each list as c (c.id)}
			<li>
				<ProductCard card={c}>
					{#snippet extra(card, quick)}
						<div class="line__row">
							{#if card.quick}<button class="link small" type="button" onclick={quick}>Move to bag</button>{/if}
							<button class="line__rm" type="button" onclick={() => dropWish(card.id)}>Remove</button>
						</div>
					{/snippet}
				</ProductCard>
			</li>
		{/each}
	</ul>
	{#if loaded && !list.length}
		<div class="empty" style="padding-block-start:0">
			<p class="lede">Nothing saved yet. Tap the heart on any piece to keep it here.</p>
			<div style="display:flex;flex-wrap:wrap;gap:10px"><a class="btn" href="/women">Discover Women</a><a class="btn btn--line" href="/men">Discover Men</a></div>
		</div>
	{/if}
</div>
