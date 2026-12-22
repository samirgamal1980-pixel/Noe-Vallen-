<script>
	import { date } from '$lib/util.js';
	let { data } = $props();
</script>

<div class="ad-bar"><h1>Journal</h1><a class="ad-btn" href="/admin/journal/new">New story</a></div>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Story</th><th>Status</th><th>Date</th></tr></thead>
		<tbody>{#each data.rows as p}<tr><td><a href="/admin/journal/{p.id}">{p.title}</a>{#if p.is_demo} <span class="ad-badge">demo</span>{/if}</td><td>{p.status === 'draft' ? 'Draft' : new Date(p.published_at) > new Date() ? 'Scheduled' : 'Published'}</td><td>{date(p.published_at)}</td></tr>{:else}<tr><td colspan="3" class="ad-quiet">No stories yet.</td></tr>{/each}</tbody>
	</table>
</div>
