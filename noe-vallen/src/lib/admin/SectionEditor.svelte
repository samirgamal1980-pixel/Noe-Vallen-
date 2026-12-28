<script>
	import Field from './Field.svelte';
	import { SECTIONS, withDefaults, itemDefaults } from '$lib/sections/schema.js';
	/** sections: [{ id, type, settings, items }] */
	let { sections = $bindable([]), cats = [], translationsOnly = false } = $props();
	let add = $state('hero');
	let openId = $state(null);
	const uid = () => Math.random().toString(36).slice(2, 10);
	const summary = (s) => s.settings.heading || s.settings.text || s.items?.[0]?.title || s.items?.[0]?.q || '';

	function addSection() {
		const s = { id: uid(), type: add, settings: withDefaults(add, {}), items: SECTIONS[add].item ? [itemDefaults(add, {})] : [] };
		sections = [...sections, s];
		openId = s.id;
	}
	function move(i, d) {
		const j = i + d;
		if (j < 0 || j >= sections.length) return;
		const a = [...sections];
		[a[i], a[j]] = [a[j], a[i]];
		sections = a;
	}
	function moveItem(s, i, d) {
		const j = i + d;
		if (j < 0 || j >= s.items.length) return;
		[s.items[i], s.items[j]] = [s.items[j], s.items[i]];
	}
</script>

<div dir={translationsOnly ? 'rtl' : undefined}>
	{#each sections as s, i (s.id)}
		{@const def = SECTIONS[s.type]}
		<details class="ad-sec" open={openId === s.id}>
			<summary><b>{def?.title || s.type}</b><span class="ad-quiet">{summary(s)}</span>
				{#if !translationsOnly}
					<button class="ad-link" type="button" onclick={(e) => { e.preventDefault(); move(i, -1); }} disabled={i === 0} aria-label="Move up">↑</button>
					<button class="ad-link" type="button" onclick={(e) => { e.preventDefault(); move(i, 1); }} disabled={i === sections.length - 1} aria-label="Move down">↓</button>
					<button class="ad-link ad-link--danger" type="button" onclick={(e) => { e.preventDefault(); if (confirm('Remove this section?')) sections = sections.filter((x) => x !== s); }}>Remove</button>
				{/if}
			</summary>
			{#if def}
				<div>
					{#each Object.entries(def.fields) as [k, f]}{#if !translationsOnly || ['text', 'textarea', 'rich'].includes(f.type)}<Field {f} bind:value={s.settings[k]} {cats} />{/if}{/each}
					{#if def.item}
						{#if !translationsOnly}<p class="ad-label" style="margin:6px 0 0">{def.item.title}s</p>{/if}
						{#each s.items as it, j}
							<div class="ad-item">
								{#if !translationsOnly}
									<div class="ad-bar" style="margin:0"><b>{def.item.title} {j + 1}{it.title ? `: ${it.title}` : it.q ? `: ${it.q}` : ''}</b>
										<span class="ad-tools">
											<button class="ad-link" type="button" onclick={() => moveItem(s, j, -1)} disabled={j === 0}>↑</button>
											<button class="ad-link" type="button" onclick={() => moveItem(s, j, 1)} disabled={j === s.items.length - 1}>↓</button>
											<button class="ad-link ad-link--danger" type="button" onclick={() => (s.items = s.items.filter((x) => x !== it))}>Remove</button>
										</span>
									</div>
								{/if}
								{#each Object.entries(def.item.fields) as [k, f]}{#if !translationsOnly || ['text', 'textarea', 'rich'].includes(f.type)}<Field {f} bind:value={it[k]} {cats} />{/if}{/each}
							</div>
						{/each}
						{#if !translationsOnly && (!def.item.max || s.items.length < def.item.max)}
							<p><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => (s.items = [...s.items, itemDefaults(s.type, {})])}>Add {def.item.title.toLowerCase()}</button></p>
						{/if}
					{/if}
				</div>
			{/if}
		</details>
	{/each}
	{#if !translationsOnly}<div class="ad-tools" style="margin-top:12px">
		<select class="ad-in" style="width:auto" bind:value={add}>{#each Object.entries(SECTIONS) as [k, d]}<option value={k}>{d.title}</option>{/each}</select>
		<button class="ad-btn ad-btn--small" type="button" onclick={addSection}>Add section</button>
	</div>{/if}
</div>
