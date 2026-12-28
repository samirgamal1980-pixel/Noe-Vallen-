<script>
	import Self from './MenuItems.svelte';
	/** A level of a menu: [{ title, url, items }]. depth limits how deep links can nest. */
	let { items = $bindable([]), depth = 1, max = 3, names = ['Top item', 'Group', 'Link'] } = $props();
	function move(i, d) {
		const j = i + d;
		if (j >= 0 && j < items.length) [items[i], items[j]] = [items[j], items[i]];
	}
</script>

<div style="display:grid;gap:8px">
	{#each items as it, i}
		<div class="ad-item" style={depth > 1 ? 'border-style:dotted' : ''}>
			<div class="ad-grid2">
				<label class="ad-field"><span>{names[depth - 1] || 'Link'}</span><input bind:value={it.title} /></label>
				<label class="ad-field"><span>Arabic title</span><input bind:value={it.arTitle} dir="rtl" /></label>
				<label class="ad-field"><span>Address</span><input bind:value={it.url} placeholder="/collections/women-dresses" /></label>
			</div>
			<div class="ad-tools">
				<button class="ad-link" type="button" onclick={() => move(i, -1)} disabled={i === 0}>↑</button>
				<button class="ad-link" type="button" onclick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
				<button class="ad-link ad-link--danger" type="button" onclick={() => items.splice(i, 1)}>Remove</button>
			</div>
			{#if depth < max}<div style="padding-inline-start:16px"><Self bind:items={it.items} depth={depth + 1} {max} {names} /></div>{/if}
		</div>
	{/each}
	<div><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => items.push({ title: '', arTitle: '', url: '', items: [] })}>Add {(names[depth - 1] || 'link').toLowerCase()}</button></div>
</div>
