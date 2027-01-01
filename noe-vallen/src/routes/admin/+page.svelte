<script>
	import { money, date } from '$lib/util.js';
	import { STATUS } from '$lib/labels.js';
	import { CURRENCIES } from '$lib/currency.js';
	let { data, form } = $props();
	const currencies = [...CURRENCIES].sort((a, b) => a.code.localeCompare(b.code));
	const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
	const country = (code) => code ? countryNames.of(code) || code : 'Unknown';
	const monthlyTotal = (currency) => Number(data.monthly.find((row) => row.currency === currency)?.total || 0);
	const funnelCount = (type) => data.funnel.find((row) => row.event_type === type)?.visitors || 0;
	const chartMax = (currency) => Math.max(1, ...data.daily.filter((row) => row.currency === currency).map((row) => Number(row.total)));
	const abandonedCount = () => Number(data.abandoned || 0);
	const percentOf = (count, total) => total > 0 ? Math.round(Number(count) / total * 100) : 0;
	const listMax = (rows, key) => Math.max(1, ...rows.map((row) => Number(row[key] || 0)));
</script>

<div class="ad-dashboard-head">
	<div><p class="ad-eyebrow">NOE VALLEN / BUSINESS</p><h1>Overview</h1><p class="ad-quiet">Reporting periods include today and use the database's calendar day.</p></div>
	<form class="ad-tools" method="GET">
		<label class="ad-field"><span>Reporting period</span><select name="days" value={data.days}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></label>
		{#if data.owner}<input type="hidden" name="salesMode" value={data.salesMode} /><input type="hidden" name="salesCurrency" value={data.salesCurrency} />{/if}
		<button class="ad-btn ad-btn--line">Apply</button>
	</form>
</div>
{#if data.checks && (!data.checks.whatsapp || !data.checks.mail || data.checks.test || data.t.demo)}
	<div class="ad-box ad-warn"><h2>Before you open the shop</h2><ul>
		{#if !data.checks.whatsapp}<li>Shop checkout is unavailable: set WHATSAPP_NUMBER.</li>{/if}
		{#if data.checks.test}<li>The bespoke payment provider is using a test key.</li>{/if}
		{#if !data.checks.mail}<li>Email is not set up (SMTP_HOST).</li>{/if}
		{#if data.t.demo}<li>Demo content is in the shop. <a href="/admin/demo">Remove it</a> when ready.</li>{/if}
	</ul></div>
{/if}
{#if data.checks && !data.checks.payments}<p class="ad-box ad-quiet">Hosted bespoke payment links are not configured. Shop orders use WhatsApp.</p>{/if}
<div class="ad-stats ad-dashboard-stats">
	{#if data.owner}
		<div>
			<span>Paid shop sales · {data.days} days</span>
			{#if data.salesError}
				<small class="ad-err" role="alert">{data.salesError}</small>
			{:else if !data.revenue.length}
				<b>—</b><small>No paid shop sales</small>
			{:else if data.salesMode === 'convert'}
				<b>{money(data.salesTotal, data.salesCurrency)}</b>
				<small>{#if data.salesRateDate}Estimated using rates updated {date(data.salesRateDate, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })} UTC. Not historical rates.{:else}All sales are already in {data.salesCurrency}.{/if}</small>
			{:else if data.salesMode === 'filter'}
				{@const sale = data.revenue.find((row) => row.currency === data.salesCurrency)}
				{#if sale}<b>{money(Number(sale.total), sale.currency)}</b><small>Paid in {sale.currency} only; other currencies excluded.</small>{:else}<b>—</b><small>No paid sales in {data.salesCurrency}.</small>{/if}
			{:else}
				{#each data.revenue as sale}<b>{money(Number(sale.total), sale.currency)}</b><small>{sale.currency}</small>{/each}
			{/if}
			<form class="ad-sales-controls" method="GET">
				<input type="hidden" name="days" value={data.days} />
				<label class="ad-field"><span>Sales display</span><select name="salesMode" value={data.salesMode}><option value="original">Original currencies</option><option value="filter">Paid in selected currency</option><option value="convert">Convert all sales</option></select></label>
				<label class="ad-field"><span>Currency</span><select name="salesCurrency" value={data.salesCurrency}>{#each currencies as currency}<option value={currency.code}>{currency.code} — {currency.name}</option>{/each}</select></label>
				<button class="ad-btn ad-btn--line ad-btn--small">Apply</button>
			</form>
		</div>
	{/if}
	{#if data.capabilities.orders}<div><span>Paid orders · {data.days} days</span><b>{data.t.orders}</b><small><a href="/admin/orders?status=all">View orders</a></small></div>{/if}
	{#if data.capabilities.visitors}<div><span>Visitors · {data.days} days</span><b>{data.visitors}</b><small><a href="/admin/visitors">Consented analytics</a></small></div>{/if}
	{#if data.capabilities.products}<div><span>Products for sale</span><b>{data.t.products}</b><small><a href="/admin/products">View catalogue</a></small></div>{/if}
	{#if data.capabilities.bespoke}<div><span>Open bespoke requests</span><b>{data.t.open_requests}</b><small><a href="/admin/bespoke">Open atelier desk</a></small></div>{/if}
	{#if data.capabilities.newsletter}<div><span>Newsletter readers</span><b>{data.t.letters}</b><small><a href="/admin/letters">View subscribers</a></small></div>{/if}
</div>
{#if data.owner}
	<div class="ad-cols ad-cols--wide">
		<section class="ad-box"><div class="ad-section-head"><div><p class="ad-eyebrow">PERFORMANCE</p><h2>Paid sales by day</h2></div><span class="ad-quiet">Last {data.days} days · by currency</span></div>
			{#each data.revenue as sale}
				<div class="ad-chart-group"><strong>{sale.currency}</strong>
					{#each data.daily.filter((row) => row.currency === sale.currency).slice().reverse() as row}
						<div class="ad-chart-row"><span>{row.day.slice(5)}</span><div class="ad-chart-track"><div style:width={`${Math.max(1, Number(row.total) / chartMax(sale.currency) * 100)}%`}></div></div><b>{money(Number(row.total), sale.currency)}</b></div>
					{/each}
				</div>
			{:else}<p class="ad-quiet">Paid shop sales will appear here. Currencies are never combined.</p>{/each}
		</section>
		<section class="ad-box"><p class="ad-eyebrow">MONTHLY TARGETS</p><h2>Sales goals</h2><p class="ad-quiet">Optional goals for {data.month}; progress is based on paid shop orders in the same currency.</p>
			{#each data.goals as goal}
				{@const actual = monthlyTotal(goal.currency)}
				{@const target = Number(goal.amount)}
				<div class="ad-goal"><div><strong>{goal.currency}</strong><span>{money(actual, goal.currency)} / {money(target, goal.currency)}</span></div><div class="ad-chart-track"><div style:width={`${Math.min(100, actual / target * 100)}%`}></div></div><small>{Math.round(actual / target * 100)}% of goal</small></div>
			{:else}<p class="ad-quiet">No goals set for this month.</p>{/each}
			{#if form?.message}<p class="ad-err" role="alert">{form.message}</p>{/if}{#if form?.saved}<p class="ad-ok" role="status">{form.saved}</p>{/if}
			<details><summary>Set or remove a goal</summary><form method="POST" action="?/goal" class="ad-form ad-goal-form">
				<label class="ad-field"><span>Month</span><input type="month" name="month" value={data.month} required /></label>
				<label class="ad-field"><span>Currency</span><select name="currency">{#each CURRENCIES as currency}<option value={currency.code} selected={currency.code === data.currency}>{currency.code} — {currency.name}</option>{/each}</select></label>
				<label class="ad-field"><span>Target amount</span><input type="number" name="amount" min="0.01" step="0.01" placeholder="Leave empty to remove" /></label><button class="ad-btn">Save goal</button>
			</form></details>
		</section>
	</div>
{/if}
{#if data.capabilities.visitors}
	<section class="ad-box"><div class="ad-section-head"><div><p class="ad-eyebrow">AUDIENCE</p><h2>Visitor journey</h2></div><a href="/admin/visitors">Detailed analytics</a></div>
		<p class="ad-quiet">Consenting browsers only. Stages are unique visitors within the selected period, not a conversion rate. Order requests are not confirmed payments.</p>
		<div class="ad-funnel">
			<div><b>{data.visitors}</b><span>Visitors</span><small>{percentOf(data.visitors, data.visitors)}% of stage</small></div>
			<div><b>{funnelCount('add_to_bag')}</b><span>Added to bag</span><small>{percentOf(funnelCount('add_to_bag'), data.visitors)}% of visitors</small></div>
			<div><b>{funnelCount('checkout')}</b><span>Opened checkout</span><small>{percentOf(funnelCount('checkout'), funnelCount('add_to_bag'))}% of bag visitors</small></div>
			<div><b>{funnelCount('order')}</b><span>Order requested</span><small>{percentOf(funnelCount('order'), funnelCount('checkout'))}% of checkout visitors</small></div>
			<div><b>{abandonedCount()}</b><span>Inactive bags</span><small>Older than 7 days</small></div>
		</div>
		<div class="ad-cols">
			<div><h3>Approximate visitor countries</h3>{#each data.countries as row}<div class="ad-ranked-row"><div class="ad-list-row"><span>{country(row.country)}</span><b>{row.visitors}</b></div><div class="ad-chart-track"><div style:width={`${Number(row.visitors) / listMax(data.countries, 'visitors') * 100}%`}></div></div></div>{:else}<p class="ad-quiet">No country data yet.</p>{/each}</div>
			<div><h3>Traffic sources</h3>{#each data.sources as row}<div class="ad-ranked-row"><div class="ad-list-row"><span class="ad-capitalize">{row.source || 'Unknown (earlier data)'}</span><b>{row.visitors}</b></div><div class="ad-chart-track"><div style:width={`${Number(row.visitors) / listMax(data.sources, 'visitors') * 100}%`}></div></div></div>{:else}<p class="ad-quiet">No source data yet.</p>{/each}</div>
		</div>
		<p class="ad-quiet ad-footnote">Country and source tracking starts after renewed consent; earlier data is unknown. A visitor can appear in more than one group. Country data: <a href="https://db-ip.com">DB-IP Country Lite</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
	</section>
{/if}
{#if data.owner}
	<div class="ad-cols">
		<section class="ad-box"><p class="ad-eyebrow">CATALOGUE</p><h2>Top products</h2><p class="ad-quiet">Pieces in paid orders · last {data.days} days</p>{#each data.products as row}<div class="ad-ranked-row"><div class="ad-list-row"><span>{row.title}</span><b>{row.quantity}</b></div><div class="ad-chart-track"><div style:width={`${Number(row.quantity) / listMax(data.products, 'quantity') * 100}%`}></div></div></div>{:else}<p class="ad-quiet">No paid product sales in this period.</p>{/each}</section>
		<section class="ad-box"><p class="ad-eyebrow">CATALOGUE</p><h2>Top categories</h2><p class="ad-quiet">Pieces grouped by their current primary category.</p>{#each data.categories as row}<div class="ad-ranked-row"><div class="ad-list-row"><span>{row.name}</span><b>{row.quantity}</b></div><div class="ad-chart-track"><div style:width={`${Number(row.quantity) / listMax(data.categories, 'quantity') * 100}%`}></div></div></div>{:else}<p class="ad-quiet">No paid category sales in this period.</p>{/each}</section>
	</div>
	<section class="ad-box"><p class="ad-eyebrow">SAVED BAGS</p><h2>Inactive bags</h2><p class="ad-quiet">Estimated from consenting browsers with no activity for at least 7 days, excluding submitted order requests. Bags stay available to customers. Snapshots expire after 30 days; country may be unknown.</p>
		<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>Product</th><th>Variant</th><th>Country</th><th class="num">Bags</th><th class="num">Pieces</th></tr></thead><tbody>
			{#each data.bags as bag}<tr><td>{bag.title}</td><td>{[bag.colour, bag.size].filter(Boolean).join(', ') || '—'}</td><td>{country(bag.country)}</td><td class="num">{bag.bags}</td><td class="num">{bag.quantity}</td></tr>{:else}<tr><td colspan="5" class="ad-quiet">No inactive bags to report yet.</td></tr>{/each}
		</tbody></table></div>
	</section>
{/if}
<div class="ad-cols">
	{#if data.capabilities.orders}<section class="ad-box"><div class="ad-section-head"><h2>Latest orders</h2><a href="/admin/orders?status=all">View all</a></div><div class="ad-table-scroll"><table class="ad-table"><tbody>{#each data.recent as o}<tr><td><a href="/admin/orders/{o.id}">{o.number}</a></td><td>{o.email}</td><td>{STATUS[o.status] || o.status}</td><td class="num">{money(o.total, o.currency)}</td><td>{date(o.created_at, { day: 'numeric', month: 'short' })}</td></tr>{:else}<tr><td class="ad-quiet">No orders yet.</td></tr>{/each}</tbody></table></div></section>{/if}
	{#if data.capabilities.products}<section class="ad-box"><div class="ad-section-head"><h2>Low stock</h2><a href="/admin/products">Catalogue</a></div><div class="ad-table-scroll"><table class="ad-table"><tbody>{#each data.low as v}<tr><td><a href="/admin/products/{v.id}">{v.title}</a></td><td>{[v.colour, v.size].filter(Boolean).join(', ')}</td><td class="num">{v.stock}</td></tr>{:else}<tr><td class="ad-quiet">Nothing is running low.</td></tr>{/each}</tbody></table></div></section>{/if}
</div>
