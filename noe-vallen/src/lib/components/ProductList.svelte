<script>
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import Crumbs from './Crumbs.svelte';
	import Dialog from './Dialog.svelte';
	import ProductCard from './ProductCard.svelte';
	import { ui, openPanel } from '$lib/state.svelte.js';
	import { moneyIn, plural } from '$lib/util.js';

	/** data: the list from the server; head: { title, trail, description, search } */
	let { list, title, trail = null, description = '', search = null, base, suggestions = [] } = $props();
	let formEl = $state();
	let t;
	const SORTS = [['featured', 'Featured'], ['newest', 'Newest'], ['bestselling', 'Bestselling'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low']];
	const cur = $derived(page.data.site?.currency || 'EUR');
	const baseCur = $derived(page.data.site?.baseCurrency || cur);
	const loc = $derived(page.data.site?.locale || 'en-IE');
	const rates = $derived(page.data.site?.exchangeRates || {});
	const sym = $derived(new Intl.NumberFormat(loc, { style: 'currency', currency: baseCur }).formatToParts(0).find((p) => p.type === 'currency')?.value || baseCur);

	function href(change) {
		const u = new URL(page.url);
		u.searchParams.delete('page');
		change(u.searchParams);
		const q = u.searchParams.toString();
		return u.pathname + (q ? '?' + q : '');
	}
	const without = (key, value) => href((q) => { const left = q.getAll(key).filter((v) => v !== value); q.delete(key); left.forEach((v) => q.append(key, v)); });
	const noPrice = $derived(href((q) => { q.delete('min'); q.delete('max'); }));
	const clearAll = $derived(href((q) => { for (const k of [...q.keys()]) if (k !== 'q' && k !== 'sort') q.delete(k); }));
	const pageHref = (n) => href((q) => (n > 1 ? q.set('page', String(n)) : q.delete('page')));
	const countText = $derived(search !== null ? plural(list.total, 'result', 'results') : plural(list.total, 'piece', 'pieces'));
	const pages = $derived.by(() => {
		const out = [];
		for (let i = 1; i <= list.pages; i++) if (i === 1 || i === list.pages || Math.abs(i - list.page) <= 1) out.push(i);
		return out.reduce((a, n) => (a.length && n - a[a.length - 1] > 1 ? [...a, 0, n] : [...a, n]), []);
	});

	const activeIn = (f) => f.values.filter((v) => v.active).length;
	const submit = () => formEl?.requestSubmit();
	function change(e) {
		clearTimeout(t);
		if (e.target.type === 'number') t = setTimeout(submit, 450);
		else submit();
	}
	function input(e) {
		if (e.target.type !== 'number') return;
		clearTimeout(t);
		t = setTimeout(submit, 700);
	}
</script>

<div class="wrap" style="display:block">
	<header class="plp__head">
		{#if search !== null}
			<h1 class="vh">{title}</h1>
			<form action="/search" method="get" role="search"><div class="searchbox"><input type="search" name="q" value={search} placeholder="What are you looking for?" aria-label="What are you looking for?" /><button class="icon-btn" type="submit" aria-label="Search"><Icon name="arrow" /></button></div></form>
		{:else}
			{#if trail}<Crumbs {trail} />{/if}
			<h1 class="d1">{title}</h1>
			{#if description}<div class="lede measure" style="max-width:52ch">{description}</div>{/if}
		{/if}
	</header>

	{#if list.all > 0 || (search !== null && list.total > 0)}
		<div class="plp__bar">
			<button type="button" aria-haspopup="dialog" onclick={() => openPanel('filters')}><Icon name="filter" /><span>Filter{list.active ? ` (${list.active})` : ''}</span></button>
			<span class="quiet" role="status" data-count>{countText}</span>
			<label><span class="vh">Sort by</span>
				<select name="sort" form="filter-form" value={list.sort} onchange={submit}>
					{#each SORTS as [k, l]}<option value={k}>{l}</option>{/each}
				</select>
			</label>
		</div>
	{/if}

	{#if list.active}
		<div class="chips">
			{#if list.price.min !== null || list.price.max !== null}
				<a href={noPrice} data-sveltekit-noscroll>{moneyIn((list.price.min ?? 0) * 100, baseCur, cur, loc, rates)} to {moneyIn((list.price.max ?? list.price.top) * 100, baseCur, cur, loc, rates)}<span class="vh">, remove filter</span><Icon name="close" /></a>
			{/if}
			{#each list.facets as f}
				{#each f.values.filter((v) => v.active) as v}
					<a href={without(f.key, v.slug)} data-sveltekit-noscroll>{v.name}<span class="vh">, remove filter</span><Icon name="close" /></a>
				{/each}
			{/each}
			<a href={clearAll} data-sveltekit-noscroll style="background:none;text-decoration:underline;text-underline-offset:4px">Clear all</a>
		</div>
	{/if}

	<div class="plp__grid">
		{#if !list.products.length}
			<div class="empty">
				{#if list.active}
					<p class="d2">No pieces match these filters.</p>
					<p>Remove a filter, or clear them all to see the full collection.</p>
					<a class="btn" href={clearAll}>Clear all</a>
				{:else if search !== null}
					{#if search}<p class="d2">Nothing matches “{search}”.</p>{:else}<p class="d2">What are you looking for?</p>{/if}
					<p class="measure">Check the spelling, or try a colour, a fabric or a garment, such as ivory, silk or coat.</p>
					<ul style="display:flex;flex-wrap:wrap;gap:4px 24px">{#each suggestions as n}<li><a class="link" href={n.url}>{n.title}</a></li>{/each}</ul>
				{:else}
					<p class="d2">This collection is being prepared.</p>
					<p>The first pieces will appear here as soon as they are ready.</p>
					<a class="btn" href="/collections">Collections</a>
				{/if}
			</div>
		{:else}
			<ul class="grid">{#each list.products as c (c.id)}<li><ProductCard card={c} heading="h2" /></li>{/each}</ul>
			{#if list.pages > 1}
				<nav class="pager" aria-label="Pages">
					{#if list.page > 1}<a href={pageHref(list.page - 1)}><Icon name="prev" /><span class="vh">Previous</span></a>{/if}
					{#each pages as n}
						{#if n === 0}<span>…</span>{:else if n === list.page}<span aria-current="page">{n}</span>{:else}<a href={pageHref(n)}>{n}</a>{/if}
					{/each}
					{#if list.page < list.pages}<a href={pageHref(list.page + 1)}><Icon name="next" /><span class="vh">Next</span></a>{/if}
				</nav>
			{/if}
		{/if}
	</div>

	<Dialog bind:open={ui.filters} class="drawer drawer--start" label="Filter" id="filters">
		<form id="filter-form" class="filter" action={base} method="get" style="display:contents" bind:this={formEl} onchange={change} oninput={input} data-sveltekit-keepfocus data-sveltekit-noscroll data-sveltekit-replacestate>
			<div class="drawer__head"><h2 class="d3">Filter</h2><button class="icon-btn" type="button" aria-label="Close" onclick={() => (ui.filters = false)}><Icon name="close" /></button></div>
			<div class="drawer__body">
				{#if search !== null}<input type="hidden" name="q" value={search} />{/if}
				{#if list.price.top > 0}
					<details open>
						<summary>Price<Icon name="plus" /></summary>
						<div class="filter__vals range">
							<div class="field"><label for="f-min">From ({sym})</label><input id="f-min" type="number" inputmode="numeric" min="0" max={list.price.top} name="min" value={list.price.min ?? ''} placeholder="0" /></div>
							<div class="field"><label for="f-max">To ({sym})</label><input id="f-max" type="number" inputmode="numeric" min="0" max={list.price.top} name="max" value={list.price.max ?? ''} placeholder={String(list.price.top)} /></div>
						</div>
					</details>
				{/if}
				{#each list.facets as f, i (f.key)}
					<details open={i < 1 || activeIn(f) > 0}>
						<summary>{f.label}{activeIn(f) ? ` (${activeIn(f)})` : ''}<Icon name="plus" /></summary>
						{#if f.key === 'size'}
							<div class="filter__vals filter__vals--tiles">
								{#each f.values as v}<label class="tile"><input type="checkbox" name={f.key} value={v.slug} checked={v.active} disabled={!v.count && !v.active} /><span>{v.name}</span></label>{/each}
							</div>
						{:else}
							<div class="filter__vals">
								{#each f.values.filter((v) => v.count || v.active) as v}
									<label class="check"><input type="checkbox" name={f.key} value={v.slug} checked={v.active} />{#if v.hex}<span class="sw" style="--c:{v.hex}"></span>{/if}<span>{v.name}</span><small>{v.count}</small></label>
								{/each}
							</div>
						{/if}
					</details>
				{/each}
				<noscript><button class="btn btn--full" type="submit">Apply</button></noscript>
			</div>
			<div class="drawer__foot" style="display:grid;gap:8px">
				<button class="btn btn--full" type="button" onclick={() => (ui.filters = false)}><span>Show {plural(list.total, 'piece', 'pieces')}</span></button>
				{#if list.active}<a class="link small" style="justify-self:center" href={clearAll}>Clear all</a>{/if}
			</div>
		</form>
	</Dialog>
</div>
