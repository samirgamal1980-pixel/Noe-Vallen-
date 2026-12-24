<script>
	import { enhance } from '$app/forms';
	import { money, date } from '$lib/util.js';
	let { data, form } = $props();
	const m = (amount, currency) => money(amount, currency, data.locale);
	const day = (value) => date(value, { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<div class="ad-bar">
	<h1>Finance</h1>
	<span class="ad-quiet">{day(data.from)} – {day(data.to)}</span>
</div>
<p class="ad-box ad-quiet">Operational cash view, grouped by currency. Refunds are recorded as full-order amounts. Discounts, processor fees, foreign-exchange conversion, tax accounting, and returned-stock adjustments are not included.</p>

<form class="ad-box ad-tools" method="GET">
	<label class="ad-field"><span>From</span><input type="date" name="from" value={data.from} required /></label>
	<label class="ad-field"><span>To</span><input type="date" name="to" value={data.to} required /></label>
	<button class="ad-btn ad-btn--line">Update period</button>
</form>

{#each data.currencies as row (row.currency)}
	<section class="ad-box">
		<h2>{row.currency} activity</h2>
		<div class="ad-stats">
			<div><b>{m(row.gross, row.currency)}</b><span>Collected from verified shop orders ({row.orders})</span></div>
			<div><b>{m(row.shipping, row.currency)}</b><span>Shipping collected</span></div>
			<div><b>{m(row.refunds, row.currency)}</b><span>Full refunds recorded</span></div>
			<div><b>{m(row.netCash, row.currency)}</b><span>Net cash receipts</span></div>
			<div><b>{m(row.cogs, row.currency)}</b><span>Recorded product costs (COGS)</span></div>
			<div><b>{m(row.expenses, row.currency)}</b><span>Operating expenses</span></div>
			<div><b>{m(row.knownCostResult, row.currency)}</b><span>Known-cost result (incomplete until costs are complete)</span></div>
			<div><b>{m(row.uncostedSales, row.currency)}</b><span>Sales with at least one missing product cost · {row.uncostedUnits} units</span></div>
		</div>
	</section>
{/each}

<section class="ad-box">
	<h2>Add an expense</h2>
	{#if form?.message}<p class="ad-err" role="alert">{form.message}</p>{:else if form?.saved}<p class="ad-ok" role="status">{form.saved}</p>{/if}
	<form class="ad-form" method="POST" action="?/save" use:enhance>
		<div class="ad-grid3">
			<label class="ad-field"><span>Description</span><input name="description" maxlength="160" required /></label>
			<label class="ad-field"><span>Category</span><select name="category" required>{#each data.categories as category}<option value={category}>{category}</option>{/each}</select></label>
			<label class="ad-field"><span>Amount</span><input name="amount" inputmode="decimal" placeholder="0.00" required /></label>
			<label class="ad-field"><span>Currency</span><input name="currency" value={data.defaultCurrency} maxlength="3" required /></label>
			<label class="ad-field"><span>Date incurred</span><input name="spent_on" type="date" value={data.today} required /></label>
			<label class="ad-field"><span>Notes</span><input name="notes" maxlength="1000" /></label>
		</div>
		<div><button class="ad-btn">Add expense</button></div>
	</form>
</section>

<section class="ad-box">
	<h2>Expenses in this period</h2>
	{#if data.hasMoreExpenses}<p class="ad-warn">Showing the latest 200 expenses in this period. Narrow the date range to see older entries.</p>{/if}
	{#if data.expenses.length}
		<div style="display:grid;gap:14px">
			{#each data.expenses as expense (expense.id)}
				<div class="ad-item">
					<form class="ad-form" method="POST" action="?/save" use:enhance>
						<input type="hidden" name="id" value={expense.id} />
						<div class="ad-grid3">
							<label class="ad-field"><span>Description</span><input name="description" value={expense.description} maxlength="160" required /></label>
							<label class="ad-field"><span>Category</span><select name="category" value={expense.category} required>{#each data.categories as category}<option value={category}>{category}</option>{/each}</select></label>
							<label class="ad-field"><span>Amount</span><input name="amount" inputmode="decimal" value={(expense.amount / 100).toFixed(2)} required /></label>
							<label class="ad-field"><span>Currency</span><input name="currency" value={expense.currency} maxlength="3" required /></label>
							<label class="ad-field"><span>Date incurred</span><input name="spent_on" type="date" value={expense.spent_on} required /></label>
							<label class="ad-field"><span>Notes</span><input name="notes" value={expense.notes} maxlength="1000" /></label>
						</div>
						<div class="ad-tools"><span class="ad-quiet">{day(expense.spent_on)} · {m(expense.amount, expense.currency)}</span><button class="ad-btn ad-btn--line ad-btn--small">Save expense</button></div>
					</form>
					<form method="POST" action="?/void" use:enhance onsubmit={(e) => { if (!confirm('Void this expense? It will be excluded from totals, but its audit history will be retained.')) e.preventDefault(); }}>
						<input type="hidden" name="id" value={expense.id} />
						<button class="ad-link ad-link--danger">Void expense</button>
					</form>
				</div>
			{/each}
		</div>
	{:else}
		<p class="ad-quiet">No expenses recorded in this period.</p>
	{/if}
</section>

<section class="ad-box">
	<h2>Expense activity</h2>
	{#if data.activity.length}
		<table class="ad-table">
			<thead><tr><th>When</th><th>Action</th><th>Expense</th><th>By</th></tr></thead>
			<tbody>{#each data.activity as entry}<tr><td>{day(entry.created_at)}</td><td>{entry.action}</td><td>{entry.description || 'Expense'}</td><td>{entry.actor || 'Former team member'}</td></tr>{/each}</tbody>
		</table>
	{:else}
		<p class="ad-quiet">No expense changes in this period.</p>
	{/if}
</section>
