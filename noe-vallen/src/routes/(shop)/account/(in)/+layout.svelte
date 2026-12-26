<script>
	import { page } from '$app/state';
	import { isAdminRole } from '$lib/admin-permissions.js';
	let { data, children } = $props();
	const links = [['/account', 'Overview'], ['/account/orders', 'Orders'], ['/account/bespoke', 'Bespoke requests'], ['/wishlist', 'Wishlist'], ['/account/details', 'Account details']];
</script>

<svelte:head><title>Your account | {page.data.site.wordmark}</title></svelte:head>

<div class="wrap pagewrap">
	<header style="display:grid;gap:10px"><h1 class="d1">Your account</h1><p class="quiet">{data.me.email}</p></header>
	<div class="acc-grid">
		<nav class="acc-nav" aria-label="Account">
			<ul>
				{#each links as [href, label]}<li><a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{label}</a></li>{/each}
				{#if isAdminRole(data.me.role)}<li><a href="/admin">Shop admin</a></li>{/if}
				<li><form method="POST" action="/account/logout"><button type="submit" style="padding-block:12px">Sign out</button></form></li>
			</ul>
		</nav>
		<div class="acc-main">{@render children()}</div>
	</div>
</div>
