<script>
	let { data } = $props();
</script>

<div class="ad-bar"><h1>Integrations</h1></div>
<p class="ad-box ad-quiet">Configuration status only; this does not test the connection. Credentials remain in the hosting environment and are never shown here.</p>
<div class="ad-box">
	<table class="ad-table">
		<thead><tr><th>Service</th><th>Status</th></tr></thead>
		<tbody>{#each data.services as service}<tr><td>{service.name}</td><td>{service.configured ? 'Configured' : 'Not configured'}</td></tr>{/each}</tbody>
	</table>
</div>
