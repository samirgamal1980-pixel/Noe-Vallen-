<script>
	let { data } = $props();
	const K = { department: 'Department', category: 'Category', collection: 'Collection' };
</script>

<div class="ad-bar"><h1>Collections</h1><a class="ad-btn" href="/admin/collections/new">New collection</a></div>
<p class="ad-quiet">Departments (Women, Men), categories (Dresses) and curated collections (The Evening Collection). Products are added to them on each product's page.</p>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Name</th><th>Kind</th><th>Address</th><th class="num">Products</th></tr></thead>
		<tbody>{#each data.rows as c}<tr><td><a href="/admin/collections/{c.id}">{c.label}</a>{#if c.is_demo} <span class="ad-badge">demo</span>{/if}</td><td>{K[c.kind]}</td><td><a href="/collections/{c.slug}" target="_blank">/collections/{c.slug}</a></td><td class="num">{c.n}</td></tr>{/each}</tbody>
	</table>
</div>
