<script>
	import { date } from '$lib/util.js';
	let { data } = $props();
	const T = { sections: 'Sections', care: 'Customer care', legal: 'Legal', plain: 'Plain' };
</script>

<div class="ad-bar"><h1>Pages</h1><div class="ad-tools"><a class="ad-btn ad-btn--line" href="/admin/pages/layouts">Shop page layouts</a><a class="ad-btn" href="/admin/pages/new">New page</a></div></div>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Title</th><th>Address</th><th>Template</th><th>Status</th><th>Changed</th></tr></thead>
		<tbody>
			{#each data.pages as p}
				<tr><td><a href="/admin/pages/{p.id}">{p.title}</a>{#if p.is_demo} <span class="ad-badge">demo</span>{/if}</td><td><a href={p.slug === 'home' ? '/' : `/${p.slug}`} target="_blank">/{p.slug === 'home' ? '' : p.slug}</a></td><td>{T[p.template]}</td><td>{p.status === 'draft' ? 'Draft' : 'Published'}</td><td>{date(p.updated_at, { day: 'numeric', month: 'short' })}</td></tr>
			{/each}
		</tbody>
	</table>
</div>
