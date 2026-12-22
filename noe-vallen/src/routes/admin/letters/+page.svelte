<script>
	import { date } from '$lib/util.js';
	let { data } = $props();
	const S = { confirmed: 'Confirmed', pending: 'Not confirmed yet', unsubscribed: 'Unsubscribed' };
</script>

<div class="ad-bar"><h1>Newsletter</h1><a class="ad-btn" href="/admin/letters/csv">Download confirmed addresses (CSV)</a></div>
<p class="ad-quiet">{data.n.confirmed} confirmed, {data.n.pending} waiting for confirmation, {data.n.gone} unsubscribed. Addresses are confirmed by email before they count. Send letters with your email tool; import the CSV there.</p>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Email</th><th>Status</th><th>Signed up at</th><th>Date</th></tr></thead>
		<tbody>{#each data.rows as r}<tr><td>{r.email}</td><td>{S[r.status]}</td><td>{r.source || ''}</td><td>{date(r.created_at)}</td></tr>{:else}<tr><td colspan="4" class="ad-quiet">No sign-ups yet.</td></tr>{/each}</tbody>
	</table>
</div>
