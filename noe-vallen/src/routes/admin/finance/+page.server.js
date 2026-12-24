import { error, fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';
import { strictCents, str } from '$lib/server/admin.js';

const EXPENSE_CATEGORIES = ['Shipping', 'Packaging', 'Marketing', 'Advertising', 'Payroll', 'Rent', 'Utilities', 'Operations', 'Other'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isDate(value) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const n = Date.parse(`${value}T00:00:00Z`);
	return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === value;
}

function dateRange(url) {
	const to = url.searchParams.get('to') || new Date().toISOString().slice(0, 10);
	const from = url.searchParams.get('from') || new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
	if (!isDate(from) || !isDate(to) || from > to) error(400, 'Choose a valid date range.');
	return { from, to };
}

function expenseSnapshot(row) {
	return {
		description: row.description,
		category: row.category,
		amount: row.amount,
		currency: row.currency,
		spent_on: row.spent_on,
		notes: row.notes
	};
}

function expenseFields(form) {
	const description = str(form, 'description', 160);
	const category = str(form, 'category', 40);
	const amountInput = str(form, 'amount', 40);
	const amount = strictCents(amountInput);
	const currency = String(form.get('currency') ?? '').trim().toUpperCase();
	const spentOn = str(form, 'spent_on', 10);
	const notes = str(form, 'notes', 1000);
	if (!description) return { message: 'Enter an expense description.' };
	if (!EXPENSE_CATEGORIES.includes(category)) return { message: 'Choose a valid expense category.' };
	if (!amountInput || amount === null || amount <= 0) return { message: 'Enter an amount greater than zero, with no more than two decimal places.' };
	if (!isDate(spentOn)) return { message: 'Choose a valid expense date.' };
	if (!/^[A-Z]{3}$/.test(currency)) return { message: 'Enter a valid three-letter currency code.' };
	try {
		new Intl.NumberFormat('en', { style: 'currency', currency });
	} catch {
		return { message: 'Enter a valid three-letter currency code.' };
	}
	return { value: { description, category, amount, currency, spent_on: spentOn, notes } };
}

export async function load({ locals, url }) {
	const user = await locals.user();
	if (user?.role !== 'owner') error(403, 'Finance is restricted to the shop owner.');
	const { from, to } = dateRange(url);
	const [sales, refunds, expenseTotals, expenses, activity, s] = await Promise.all([
		sql`with order_costs as (
				select o.id, o.currency, o.total, o.shipping,
					coalesce(sum(i.unit_cost_snapshot::bigint * i.quantity) filter (where i.unit_cost_snapshot is not null), 0) as cogs,
					bool_and(i.unit_cost_snapshot is not null) as costs_complete,
					coalesce(sum(i.quantity) filter (where i.unit_cost_snapshot is null), 0) as uncosted_units
				from orders o join order_items i on i.order_id = o.id
				where o.kind = 'shop' and o.status in ('paid', 'shipped', 'completed', 'refunded')
					and o.paid_at >= ${from}::date and o.paid_at < (${to}::date + interval '1 day')
				group by o.id
			)
			select currency, sum(total) as gross_collected, sum(shipping) as shipping_collected,
				sum(cogs) as cogs_recorded,
				coalesce(sum(total) filter (where not costs_complete), 0) as uncosted_sales,
				sum(uncosted_units) as uncosted_units, count(*) as order_count
			from order_costs group by currency order by currency`,
		sql`select currency, sum(total) as amount, count(*) as count
			from orders where kind = 'shop' and status = 'refunded'
				and refunded_at >= ${from}::date and refunded_at < (${to}::date + interval '1 day')
			group by currency order by currency`,
		sql`select currency, sum(amount) as amount
			from expenses where voided_at is null and spent_on between ${from}::date and ${to}::date
			group by currency order by currency`,
		sql`select id, description, category, amount, currency, spent_on::text as spent_on, notes
			from expenses where voided_at is null and spent_on between ${from}::date and ${to}::date
			order by spent_on desc, created_at desc limit 201`,
		sql`select e.action, e.created_at, coalesce(e.after_state->>'description', e.before_state->>'description') as description,
				u.email as actor
			from expense_events e left join auth.users u on u.id = e.actor_id
			where e.created_at >= ${from}::date and e.created_at < (${to}::date + interval '1 day')
			order by e.created_at desc limit 50`,
		settings()
	]);
	const byCurrency = new Map();
	const get = (currency) => {
		if (!byCurrency.has(currency)) byCurrency.set(currency, {
			currency, gross: 0, shipping: 0, refunds: 0, cogs: 0, expenses: 0, uncostedSales: 0, uncostedUnits: 0, orders: 0
		});
		return byCurrency.get(currency);
	};
	for (const row of sales) {
		const item = get(row.currency);
		item.gross = Number(row.gross_collected);
		item.shipping = Number(row.shipping_collected);
		item.cogs = Number(row.cogs_recorded);
		item.uncostedSales = Number(row.uncosted_sales);
		item.uncostedUnits = Number(row.uncosted_units);
		item.orders = Number(row.order_count);
	}
	for (const row of refunds) {
		const item = get(row.currency);
		item.refunds = Number(row.amount);
		item.refundCount = Number(row.count);
	}
	for (const row of expenseTotals) get(row.currency).expenses = Number(row.amount);
	if (!byCurrency.size) get(s.site.currency);
	const currencies = [...byCurrency.values()].map((item) => ({
		...item,
		netCash: item.gross - item.refunds,
		knownCostResult: item.gross - item.refunds - item.cogs - item.expenses
	}));
	return {
		from,
		to,
		today: new Date().toISOString().slice(0, 10),
		defaultCurrency: s.site.currency,
		locale: s.site.locale,
		currencies,
		categories: EXPENSE_CATEGORIES,
		expenses: expenses.slice(0, 200),
		hasMoreExpenses: expenses.length > 200,
		activity
	};
}

export const actions = {
	save: async ({ request, locals }) => {
		const user = await locals.user();
		if (user?.role !== 'owner') return fail(403, { message: 'Only the owner can manage finance records.' });
		const form = await request.formData();
		const parsed = expenseFields(form);
		if (parsed.message) return fail(422, { message: parsed.message });
		const value = parsed.value;
		const id = str(form, 'id', 36);
		if (id && !UUID.test(id)) return fail(422, { message: 'The expense record is not valid. Reload the page and try again.' });
		if (!id) {
			await sql.begin(async (tx) => {
				const [created] = await tx`insert into expenses (description, category, amount, currency, spent_on, notes, created_by, updated_by)
					values (${value.description}, ${value.category}, ${value.amount}, ${value.currency}, ${value.spent_on}, ${value.notes}, ${user.id}, ${user.id})
					returning id, description, category, amount, currency, spent_on::text as spent_on, notes`;
				await tx`insert into expense_events (expense_id, actor_id, action, after_state)
					values (${created.id}, ${user.id}, 'created', ${tx.json(expenseSnapshot(created))})`;
			});
			return { saved: 'Expense added.' };
		}
		const updated = await sql.begin(async (tx) => {
			const [before] = await tx`select id, description, category, amount, currency, spent_on::text as spent_on, notes
				from expenses where id = ${id} and voided_at is null for update`;
			if (!before) return null;
			const [after] = await tx`update expenses set description = ${value.description}, category = ${value.category},
				amount = ${value.amount}, currency = ${value.currency}, spent_on = ${value.spent_on}, notes = ${value.notes},
				updated_by = ${user.id}, updated_at = now()
				where id = ${id} and voided_at is null
				returning id, description, category, amount, currency, spent_on::text as spent_on, notes`;
			await tx`insert into expense_events (expense_id, actor_id, action, before_state, after_state)
				values (${id}, ${user.id}, 'updated', ${tx.json(expenseSnapshot(before))}, ${tx.json(expenseSnapshot(after))})`;
			return after;
		});
		if (!updated) return fail(404, { message: 'Expense not found, or it has already been voided.' });
		return { saved: 'Expense updated.' };
	},
	void: async ({ request, locals }) => {
		const user = await locals.user();
		if (user?.role !== 'owner') return fail(403, { message: 'Only the owner can manage finance records.' });
		const id = String((await request.formData()).get('id') || '').trim();
		if (!UUID.test(id)) return fail(422, { message: 'The expense record is not valid. Reload the page and try again.' });
		const voided = await sql.begin(async (tx) => {
			const [before] = await tx`select id, description, category, amount, currency, spent_on::text as spent_on, notes
				from expenses where id = ${id} and voided_at is null for update`;
			if (!before) return false;
			await tx`update expenses set voided_at = now(), voided_by = ${user.id}, updated_by = ${user.id}, updated_at = now()
				where id = ${id} and voided_at is null`;
			await tx`insert into expense_events (expense_id, actor_id, action, before_state, after_state)
				values (${id}, ${user.id}, 'voided', ${tx.json(expenseSnapshot(before))}, ${tx.json({ voided: true })})`;
			return true;
		});
		if (!voided) return fail(404, { message: 'Expense not found, or it has already been voided.' });
		return { saved: 'Expense voided; its audit history was retained.' };
	}
};
