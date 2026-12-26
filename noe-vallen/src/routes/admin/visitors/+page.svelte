<script>
	let { data } = $props();
	const day = (value) => new Intl.DateTimeFormat('en', {
		day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
	}).format(new Date(`${value}T00:00:00Z`));
	const month = (value) => new Intl.DateTimeFormat('en', {
		month: 'long', year: 'numeric', timeZone: 'UTC'
	}).format(new Date(`${value}T00:00:00Z`));
	const dailyTotal = $derived(data.daily.reduce((total, row) => total + row.visitors, 0));
	const monthlyTotal = $derived(data.monthly.at(-1)?.visitors || 0);
</script>

<div class="ad-bar"><h1>Visitors &amp; views</h1></div>
<p class="ad-box ad-quiet">Visitor and page/product totals include only browsers with Analytics consent. IP addresses are stored only when Marketing consent is also enabled; they are not shown in this report and are cleared after 365 days. View events are deleted after 400 days. Counts begin when this feature is deployed.</p>

<div class="ad-stats">
	<div><b>{dailyTotal}</b><span>Visitor-days in the last 30 days</span></div>
	<div><b>{monthlyTotal}</b><span>Unique visitors this month</span></div>
	<div><b>{data.pageViews}</b><span>Page views in the last 30 days</span></div>
</div>

<section class="ad-box">
	<h2>Daily visitors · last 30 days</h2>
	<table class="ad-table">
		<thead><tr><th scope="col">Date</th><th scope="col" class="num">Unique visitors</th></tr></thead>
		<tbody>{#each data.daily as row (row.period)}<tr><td>{day(row.period)}</td><td class="num">{row.visitors}</td></tr>{/each}</tbody>
	</table>
</section>

<section class="ad-box">
	<h2>Most viewed pages · last 30 days</h2>
	<table class="ad-table">
		<thead><tr><th scope="col">Page</th><th scope="col" class="num">Visitors</th><th scope="col" class="num">Views</th></tr></thead>
		<tbody>{#each data.pages as row (row.page_path)}<tr><td>{row.page_path}</td><td class="num">{row.visitors}</td><td class="num">{row.views}</td></tr>{/each}</tbody>
	</table>
</section>

<section class="ad-box">
	<h2>Most viewed products · last 30 days</h2>
	<table class="ad-table">
		<thead><tr><th scope="col">Product</th><th scope="col" class="num">Visitors</th><th scope="col" class="num">Views</th></tr></thead>
		<tbody>{#each data.products as row (row.slug)}<tr><td>{row.title}</td><td class="num">{row.visitors}</td><td class="num">{row.views}</td></tr>{/each}</tbody>
	</table>
</section>

<section class="ad-box">
	<h2>Monthly visitors · last 12 months</h2>
	<table class="ad-table">
		<thead><tr><th scope="col">Month</th><th scope="col" class="num">Unique visitors</th></tr></thead>
		<tbody>{#each data.monthly as row (row.period)}<tr><td>{month(row.period)}</td><td class="num">{row.visitors}</td></tr>{/each}</tbody>
	</table>
</section>
