<script>
	import '$lib/admin.css';
	import { page } from '$app/state';
	let { data, children } = $props();
	const nav = $derived([
		['/admin', 'Overview'],
		['/admin/orders', 'Orders', data.counts.orders],
		['/admin/bespoke', 'Atelier desk', data.counts.bespoke],
		['/admin/products', 'Products'],
		['/admin/collections', 'Collections'],
		['/admin/pages', 'Pages'],
		['/admin/journal', 'Journal'],
		['/admin/menus', 'Menus'],
		['/admin/media', 'Photographs'],
		['/admin/reviews', 'Reviews', data.counts.reviews],
		['/admin/messages', 'Messages', data.counts.messages],
		['/admin/letters', 'Newsletter'],
		['/admin/team', 'Team'],
		['/admin/settings', 'Settings'],
		['/admin/demo', 'Demo content']
	]);
	const on = (href) => (href === '/admin' ? page.url.pathname === '/admin' : page.url.pathname.startsWith(href));
</script>

<svelte:head><title>Admin | {data.wordmark}</title><meta name="robots" content="noindex" /></svelte:head>

<div class="ad">
	<aside class="ad-side">
		<a class="ad-brand" href="/">{data.wordmark}</a>
		<nav aria-label="Admin">
			<ul>
				{#each nav as [href, label, n]}
					<li><a {href} aria-current={on(href) ? 'page' : undefined}>{label}{#if n}<span class="ad-n">{n}</span>{/if}</a></li>
				{/each}
			</ul>
		</nav>
		<p class="ad-who">{data.user.email}<br /><a href="/account">Your account</a> · <a href="/">View the shop</a></p>
	</aside>
	<main class="ad-main" id="main">{@render children()}</main>
</div>
