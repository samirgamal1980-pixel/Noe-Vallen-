<script>
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import Icon from './Icon.svelte';
	import Img from './Img.svelte';
	import Media from './Media.svelte';
	import Dialog from './Dialog.svelte';
	import { ui, wish, openPanel } from '$lib/state.svelte.js';

	let { site, user, count = 0, solidFrom = 40 } = $props();
	const menu = $derived(site.menus.primary?.items || []);
	const here = $derived(page.url.pathname);
	const inTrail = (n) => n.url === here || (n.items || []).some(inTrail);
	const story = (title) => site.stories.find((s) => s.item?.trim().toLowerCase() === title.trim().toLowerCase() && s.title);
	const panelId = (i) => `mega-${i}`;
	const panels = $derived(menu.map((n, i) => ({ n, i, s: story(n.title) })).filter((x) => x.n.items.length));

	let openId = $state(null);
	let up = $state(false);
	let solid = $state(false);
	let headerEl = $state();
	let t;
	let last = 0;
	const hover = () => matchMedia('(hover: hover)').matches;
	function show(id) {
		openId = id;
		onScroll();
	}
	function plan(id, ms) {
		clearTimeout(t);
		t = setTimeout(() => show(id), openId && id ? 60 : ms);
	}
	function onScroll() {
		const y = scrollY;
		const goingUp = y > last && y > 260 && !openId;
		if (Math.abs(y - last) > 6 || y < 10) {
			up = goingUp;
			document.querySelector('.app')?.classList.toggle('nav-up', goingUp);
			last = y;
		}
		solid = y > solidFrom || !!openId;
	}
	function topClick(e, id) {
		if (!hover() || e.detail === 0) {
			if (openId !== id) {
				e.preventDefault();
				show(id);
			}
		}
	}
	function topKey(e, id) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			show(id);
			requestAnimationFrame(() => document.getElementById(id)?.querySelector('a')?.focus());
		}
	}
	function onKey(e) {
		if (e.key === 'Escape' && openId) {
			const id = openId;
			const inside = headerEl?.contains(document.activeElement);
			show(null);
			if (inside) headerEl.querySelector(`[aria-controls="${id}"]`)?.focus();
		}
	}
	function focusOut(e) {
		if (openId && e.relatedTarget && !headerEl.contains(e.relatedTarget)) show(null);
	}
	afterNavigate(() => {
		show(null);
		ui.menu = false;
	});
</script>

<svelte:window onscroll={onScroll} onkeydown={onKey} />

{#if site.announce}
	<div class="bar" role="region" aria-label="Announcement">
		{#if site.announce.link}<a href={site.announce.link}>{site.announce.text}</a>{:else}{site.announce.text}{/if}
	</div>
{/if}
<header class={['header-wrap', up && 'is-up']}>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class={['header', solid && 'is-solid']} bind:this={headerEl} onmouseleave={() => hover() && plan(null, 220)} onfocusout={focusOut}>
		<div class="header__row">
			<div>
				<button class="icon-btn burger" type="button" aria-label="Menu" aria-haspopup="dialog" onclick={() => openPanel('menu')}><Icon name="menu" /></button>
				<button class="icon-btn only-narrow" type="button" aria-haspopup="dialog" aria-label="Search" onclick={() => openPanel('search')}><Icon name="search" /></button>
				<nav class="nav" aria-label="Main">
					<ul>
						{#each menu as n, i}
							<li>
								{#if n.items.length}
									<a class="nav__top" href={n.url || '#'} aria-expanded={openId === panelId(i)} aria-controls={panelId(i)} aria-current={inTrail(n) ? 'true' : undefined}
										onmouseenter={() => hover() && plan(panelId(i), 110)} onclick={(e) => topClick(e, panelId(i))} onkeydown={(e) => topKey(e, panelId(i))}>{n.title}</a>
								{:else}
									<a class="nav__top" href={n.url} aria-current={n.url === here ? 'page' : undefined} onmouseenter={() => plan(null, 160)}>{n.title}</a>
								{/if}
							</li>
						{/each}
					</ul>
				</nav>
			</div>
			<a class="wordmark" href="/" aria-label="{site.wordmark}, Home" translate="no">
				{#if site.logo}<Img media={site.logo} sizes="220px" eager alt={site.wordmark} max={540} />{:else}{site.wordmark}{/if}
			</a>
			<div class="tools">
				<button class="icon-btn only-wide" type="button" aria-haspopup="dialog" aria-label="Search" onclick={() => openPanel('search')}><Icon name="search" /></button>
				<a class="icon-btn acct" href="/account" aria-label="Account"><Icon name="account" />{#if user}<i class="acct__on" aria-hidden="true"></i>{/if}</a>
				<a class="icon-btn only-wide" href="/wishlist" aria-label="Wishlist"><Icon name="heart" /><span class="count" hidden={!wish.ids.length}>{wish.ids.length}</span></a>
				<a class="icon-btn" href="/bag" aria-haspopup="dialog" aria-label="Shopping bag" onclick={(e) => { if (here !== '/bag') { e.preventDefault(); openPanel('bag'); } }}><Icon name="bag" /><span class="count" hidden={!count}>{count}</span></a>
			</div>
		</div>
		{#each panels as { n, i, s }}
			{#if true}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class={['mega', openId === panelId(i) && 'is-open']} id={panelId(i)} onmouseenter={() => clearTimeout(t)}>
					<div class="mega__in">
						<div class="mega__cols">
							{#each n.items as g}
								<div>
									<p class="mega__t">{g.title}</p>
									<ul>
										{#each g.items as c}<li><a href={c.url} aria-current={c.url === here ? 'page' : undefined}>{c.title}</a></li>{/each}
									</ul>
								</div>
							{/each}
						</div>
						{#if s}
							<a class="mega__story" href={s.link || n.url}>
								<Media media={s.image} ratio="r45" class="reveal" sizes="22vw" max={960} />
								<span style="display:grid;gap:12px"><span class="d3">{s.title}</span><span class="small">{s.text}</span><span><span class="link link--hover small">{s.cta}</span></span></span>
							</a>
						{/if}
					</div>
				</div>
			{/if}
		{/each}
	</div>
</header>
<div class={['scrim', !!openId && 'is-on']}></div>

<Dialog bind:open={ui.menu} class="drawer drawer--start" label="Menu">
	<div class="drawer__head"><span class="wordmark" style="font-size:22px" translate="no">{site.wordmark}</span><button class="icon-btn" type="button" aria-label="Close" onclick={() => (ui.menu = false)}><Icon name="close" /></button></div>
	<div class="drawer__body">
		<nav class="mm" aria-label="Main">
			{#each menu as n}
				{#if n.items.length}
					<details name="mm">
						<summary>{n.title}<Icon name="plus" /></summary>
						<div class="mm__group">
							{#if n.url}<a class="link small" href={n.url}>Enter {n.title}</a>{/if}
							{#each n.items as g}
								<h3>{g.title}</h3>
								<ul>{#each g.items as c}<li><a href={c.url}>{c.title}</a></li>{/each}</ul>
							{/each}
						</div>
					</details>
				{:else}
					<a class="mm__link" href={n.url}>{n.title}</a>
				{/if}
			{/each}
		</nav>
		<div class="mm__foot">
			<a href="/wishlist">Wishlist {wish.ids.length ? `(${wish.ids.length})` : ''}</a>
			<a href="/account">Account</a>
			<a href="/contact">Contact us</a>
		</div>
	</div>
</Dialog>
