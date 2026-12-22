<script>
	import { page } from '$app/state';
	import { money } from '$lib/util.js';
	import { src } from '$lib/img.js';
	let { data } = $props();
</script>

<div class="ad-bar"><h1>Products</h1><a class="ad-btn" href="/admin/products/new">New product</a></div>
<form class="ad-tools" style="margin-bottom:14px" method="get">
	<input class="ad-in" style="width:260px" type="search" name="q" value={data.q} placeholder="Name or SKU" />
	<select class="ad-in" style="width:auto" name="status" value={data.status} onchange={(e) => e.currentTarget.form.requestSubmit()}><option value="">All</option><option value="active">For sale</option><option value="draft">Drafts</option><option value="archived">Archived</option></select>
	<button class="ad-btn ad-btn--line ad-btn--small" type="submit">Search</button>
</form>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th></th><th>Product</th><th>Status</th><th class="num">Price</th><th class="num">Stock</th></tr></thead>
		<tbody>
			{#each data.rows as p}
				<tr>
					<td>{#if p.image}<img src={src(p.image, 540)} alt="" />{/if}</td>
					<td><a href="/admin/products/{p.id}">{p.title}</a>{#if p.is_demo} <span class="ad-badge">demo</span>{/if}<br /><small class="ad-quiet">{p.variants} variants</small></td>
					<td>{{ active: 'For sale', draft: 'Draft', archived: 'Archived' }[p.status]}</td>
					<td class="num">{money(p.price, page.data.currency)}</td>
					<td class="num">{p.stock}</td>
				</tr>
			{:else}<tr><td colspan="5" class="ad-quiet">No products.</td></tr>{/each}
		</tbody>
	</table>
</div>
