<script>
	let { data } = $props();
</script>

<div class="ad-bar"><h1>Customers</h1></div>
<p class="ad-quiet">Customer accounts and shop-order email addresses. Showing up to 100 results.</p>
<form class="ad-tools" style="margin-bottom:14px">
	<label class="ad-field"><span>Search by name or email</span><input type="search" name="q" value={data.q} /></label>
	<button class="ad-btn ad-btn--line">Search</button>
</form>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Name</th><th>Email</th><th>Account</th><th class="num">Orders</th></tr></thead>
		<tbody>
			{#each data.rows as customer}
				<tr><td>{customer.name || '—'}</td><td><a href="/admin/orders?status=all&q={encodeURIComponent(customer.email)}">{customer.email}</a></td><td>{customer.registered ? 'Registered' : 'Guest'}</td><td class="num">{customer.orders}</td></tr>
			{:else}
				<tr><td colspan="4" class="ad-quiet">No customers found.</td></tr>
			{/each}
		</tbody>
	</table>
</div>
