<script>
	import '$lib/admin.css';
	import { page } from '$app/state';
	import { canAccessAdminPath, ROLE_LABELS } from '$lib/admin-permissions.js';
	let { data, children } = $props();
	const nav = $derived([
		{ label: 'Overview', links: [['/admin', 'Dashboard']] },
		{ label: 'Operations', links: [['/admin/orders', 'Orders', data.counts.orders], ['/admin/customers', 'Customers'], ['/admin/bespoke', 'Atelier desk', data.counts.bespoke]] },
		{ label: 'Catalogue', links: [['/admin/products', 'Products'], ['/admin/collections', 'Collections'], ['/admin/reviews', 'Reviews', data.counts.reviews]] },
		{ label: 'Content', links: [['/admin/pages', 'Pages'], ['/admin/journal', 'Journal'], ['/admin/menus', 'Menus'], ['/admin/media', 'Photographs']] },
		{ label: 'Customer care', links: [['/admin/messages', 'Messages', data.counts.messages], ['/admin/letters', 'Newsletter']] },
		{ label: 'Business', links: [['/admin/finance', 'Finance'], ['/admin/visitors', 'Visitors & views'], ['/admin/discounts', 'Discounts'], ['/admin/integrations', 'Integrations'], ['/admin/team', 'Team'], ['/admin/settings', 'Settings'], ['/admin/demo', 'Demo content']] }
	].map((group) => ({
		...group,
		links: group.links.filter(([href]) => canAccessAdminPath(data.user.role, href))
	})).filter((group) => group.links.length));
	const on = (href) => (href === '/admin' ? page.url.pathname === '/admin' : page.url.pathname.startsWith(href));
	const alerts = $derived([
		{ href: '/admin/orders', label: 'Paid orders to send', count: data.counts.orders },
		{ href: '/admin/bespoke', label: 'New bespoke requests', count: data.counts.bespoke },
		{ href: '/admin/reviews', label: 'Reviews to moderate', count: data.counts.reviews },
		{ href: '/admin/messages', label: 'Messages to handle', count: data.counts.messages }
	].filter((item) => item.count && canAccessAdminPath(data.user.role, item.href)));
</script>

<svelte:head><title>Admin | {data.wordmark}</title><meta name="robots" content="noindex" /></svelte:head>

<div class="ad">
	<aside class="ad-side">
		<a class="ad-brand" href="/">{data.wordmark}</a>
		<nav aria-label="Admin">
			{#each nav as group}
				<section class="ad-nav-group">
					<h2>{group.label}</h2>
					<ul>
						{#each group.links as [href, label, n]}
							<li><a {href} aria-current={on(href) ? 'page' : undefined}>{label}{#if n}<span class="ad-n">{n}</span>{/if}</a></li>
						{/each}
					</ul>
				</section>
			{/each}
		</nav>
		<p class="ad-who">{data.user.email}<br />{ROLE_LABELS[data.user.role] || 'Team member'}<br /><a href="/account">Your account</a> · <a href="/">View the shop</a></p>
	</aside>
	<main class="ad-main" id="main">
		<div class="ad-topbar">
			<form action="/admin/search" class="ad-search" role="search">
				<label><span class="vh">Search admin</span><input class="ad-in" name="q" type="search" placeholder="Search admin" value={page.url.pathname === '/admin/search' ? page.url.searchParams.get('q') || '' : ''} /></label>
				<button class="ad-btn ad-btn--line">Search</button>
			</form>
			<details class="ad-alerts"><summary>Needs attention{#if alerts.length} <span class="ad-alert-count">{alerts.reduce((n, item) => n + item.count, 0)}</span>{/if}</summary>
				<div>{#each alerts as alert}<a href={alert.href}>{alert.label} <b>{alert.count}</b></a>{:else}<span class="ad-quiet">Nothing needs attention.</span>{/each}</div>
			</details>
		</div>
		{@render children()}
	</main>
</div>
