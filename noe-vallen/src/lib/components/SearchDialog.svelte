<script>
	import Icon from './Icon.svelte';
	import Dialog from './Dialog.svelte';
	import Media from './Media.svelte';
	import Price from './Price.svelte';
	import { ui } from '$lib/state.svelte.js';
	import { afterNavigate } from '$app/navigation';

	let { site } = $props();
	let q = $state('');
	let res = $state(null);
	let t;
	let ticket = 0;
	const places = $derived(site.menus.suggestions?.items || []);

	function input() {
		clearTimeout(t);
		t = setTimeout(async () => {
			const v = q.trim();
			if (v.length < 2) return (res = null);
			const k = ++ticket;
			try {
				const r = await fetch('/api/suggest?q=' + encodeURIComponent(v));
				const j = await r.json();
				if (k === ticket) res = j;
			} catch {}
		}, 180);
	}
	afterNavigate(() => (ui.search = false));
</script>

<Dialog bind:open={ui.search} class="searchtop" label="Search" id="search" onopen={(d) => d.querySelector('input')?.select()}>
	<div class="wrap" style="display:block;padding-block:22px 10px">
		<form action="/search" method="get" role="search">
			<div class="searchbox">
				<!-- svelte-ignore a11y_autofocus -->
				<input type="search" name="q" bind:value={q} oninput={input} placeholder="What are you looking for?" aria-label="What are you looking for?" autocomplete="off" autocorrect="off" spellcheck="false" aria-controls="suggest" autofocus />
				<button class="icon-btn" type="submit" aria-label="Search"><Icon name="arrow" /></button>
				<button class="icon-btn" type="button" aria-label="Close" onclick={() => (ui.search = false)}><Icon name="close" /></button>
			</div>
		</form>
		<div id="suggest" aria-live="polite">
			{#if !res}
				<div class="suggest">
					<div>
						<p class="small quiet">Places to start</p>
						<ul>{#each places as n}<li><a href={n.url}>{n.title}</a></li>{/each}</ul>
					</div>
				</div>
			{:else if !res.products.length && !res.cats.length && !res.posts.length}
				<div class="suggest">
					<div style="grid-column:1/-1">
						<p class="lede">Nothing matches “{res.q}”.</p>
						<p class="small quiet">Check the spelling, or try a colour, a fabric or a garment, such as ivory, silk or coat.</p>
					</div>
				</div>
			{:else}
				<div class="suggest">
					<div style="display:grid;gap:22px;align-content:start">
						{#if res.cats.length}<div><p class="small quiet">Collections</p><ul>{#each res.cats as c}<li><a href="/collections/{c.slug}">{c.title}</a></li>{/each}</ul></div>{/if}
						{#if res.posts.length}<div><p class="small quiet">Journal</p><ul>{#each res.posts as p}<li><a href="/journal/{p.slug}">{p.title}</a></li>{/each}</ul></div>{/if}
					</div>
					<div>
						<ul class="suggest__products">
							{#each res.products as p (p.id)}
								<li><a href={p.url}><Media media={p.image} ratio="r34" sizes="(min-width: 860px) 12vw, 45vw" alt={p.title} max={540} /><span>{p.title}<br /><Price price={p.price} compare={p.compare_at} from={p.from} /></span></a></li>
							{/each}
						</ul>
						<p style="margin-block-start:20px"><a class="link" href="/search?q={encodeURIComponent(res.q)}">See all results for “{res.q}”</a></p>
					</div>
				</div>
			{/if}
		</div>
	</div>
</Dialog>
