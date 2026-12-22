<script>
	import { date } from '$lib/util.js';
	let { data } = $props();
</script>

<div class="ad-bar"><h1>Atelier desk</h1><a class="ad-btn ad-btn--line ad-btn--small" href="/admin/settings#bespoke">Desk settings</a></div>
<nav class="ad-tabs">
	<a href="?status=open" aria-current={data.status === 'open' ? 'page' : undefined}>Open</a>
	{#each data.statuses as s}<a href="?status={encodeURIComponent(s)}" aria-current={data.status === s ? 'page' : undefined}>{s}{data.counts[s] ? ` (${data.counts[s]})` : ''}</a>{/each}
	<a href="?status=all" aria-current={data.status === 'all' ? 'page' : undefined}>All</a>
</nav>
<form class="ad-tools" style="margin-bottom:14px"><input type="hidden" name="status" value={data.status} /><input class="ad-in" style="width:280px" type="search" name="q" value={data.q} placeholder="Name, email or reference" /><button class="ad-btn ad-btn--line ad-btn--small">Search</button></form>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Reference</th><th>Customer</th><th>Occasion</th><th>Status</th><th>Received</th></tr></thead>
		<tbody>
			{#each data.rows as r}
				<tr>
					<td><a href="/admin/bespoke/{r.id}">{r.ref}</a></td>
					<td>{r.name}<br /><small class="ad-quiet">{r.email}</small></td>
					<td>{r.occasion}{r.event_date ? `, ${date(r.event_date)}` : ''}{r.images ? `, ${r.images} image${r.images === 1 ? '' : 's'}` : ''}</td>
					<td><span class={['ad-badge', r.status === 'New Request' && 'ad-badge--hot']}>{r.status}</span></td>
					<td>{date(r.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
				</tr>
			{:else}<tr><td colspan="5" class="ad-quiet">No requests here.</td></tr>{/each}
		</tbody>
	</table>
</div>
