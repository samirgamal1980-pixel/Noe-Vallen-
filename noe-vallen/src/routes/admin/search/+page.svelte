<script>let { data } = $props();</script>

<h1>Search</h1>
<p class="ad-quiet">Search orders, customers, products, bespoke requests, pages and journal stories available to your role. Up to 10 results per area.</p>
{#if data.q.length < 2}
	<p class="ad-box">Enter at least two characters in the search above.</p>
{:else if !data.groups.length}
	<p class="ad-box">No results for “{data.q}”.</p>
{:else}
	{#each data.groups as group}
		<section class="ad-box"><h2>{group.title}</h2>
			{#each group.rows as row}<div class="ad-list-row"><a href={row.href}>{row.title}</a><span class="ad-quiet">{row.detail}</span></div>{/each}
		</section>
	{/each}
{/if}
