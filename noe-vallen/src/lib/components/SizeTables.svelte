<script>
	import { page } from '$app/state';
	let { guide = 'women', only = false } = $props();
	const start = () => guide;
	let current = $state(start());
	let unit = $state('cm');
	const sizes = $derived(page.data.site?.sizes || {});
	const parse = (t) => String(t || '').split('\n').map((r) => r.trim()).filter(Boolean).map((r) => r.split('|').map((c) => c.trim()));
	const tables = $derived([['women', 'Women'], ['men', 'Men']].map(([g, label]) => ({ g, label, rows: parse(sizes[g]) })));
	const conv = (c) => (unit === 'cm' ? c : c.replace(/\d+(\.\d+)?/g, (n) => String(Math.round((n / 2.54) * 2) / 2)));
</script>

<div style="display:grid;gap:26px">
	<div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between">
		{#if !only}
			<div class="seg" role="group" aria-label="Collection">
				<button type="button" aria-pressed={current === 'women'} onclick={() => (current = 'women')}>Women</button>
				<button type="button" aria-pressed={current === 'men'} onclick={() => (current = 'men')}>Men</button>
			</div>
		{/if}
		<div class="seg" role="group" aria-label="Unit">
			<button type="button" aria-pressed={unit === 'cm'} onclick={() => (unit = 'cm')}>Centimetres</button>
			<button type="button" aria-pressed={unit === 'in'} onclick={() => (unit = 'in')}>Inches</button>
		</div>
	</div>
	{#each tables as { g, label, rows }}
		{#if rows.length > 1 && (!only || g === guide)}
			<div class="tscroll" hidden={g !== current}>
				<table class="table">
					<caption class="vh">{label}</caption>
					<thead><tr>{#each rows[0] as c}<th scope="col">{c}</th>{/each}</tr></thead>
					<tbody>
						{#each rows.slice(1).filter((r) => r.length > 1) as r}
							<tr>{#each r as c, i}{#if i === 0}<th scope="row">{c}</th>{:else}<td>{i > 1 ? conv(c) : c}</td>{/if}{/each}</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/each}
	{#if sizes.note}<p class="note">{sizes.note}</p>{/if}
</div>
