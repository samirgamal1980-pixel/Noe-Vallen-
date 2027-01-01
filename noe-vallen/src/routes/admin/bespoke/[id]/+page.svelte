<script>
	import { enhance } from '$app/forms';
	import { money, date } from '$lib/util.js';
	import { bespokeAmount } from '$lib/bespoke-amount.js';
	let { data, form } = $props();
	const r = $derived(data.r);
	const d = $derived(r.design || {});
	const when = (x) => date(x, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
	const startStatus = () => data.r.status;
	let status = $state(startStatus());
	let email = $state(false);
	$effect(() => {
		email = !!data.conf.notify?.[status];
	});
	const q0 = () => data.r.quote;
	const q = q0();
	let total = $state(q ? (q.total / 100).toString() : '');
	let summary = $state(q?.summary || '');
	let stages = $state(q ? q.stages.map((s) => ({ label: s.label, amount: (s.amount / 100).toString(), due: s.due || '' })) : []);
	const sum = $derived(stages.reduce((n, s) => n + (bespokeAmount(s.amount, data.currency) || 0), 0));
	function split() {
		const t = bespokeAmount(total, data.currency);
		if (!t) return;
		const dep = Math.round(t * (Number(data.conf.deposit) || 50) / 100);
		stages = [{ label: 'Deposit', amount: (dep / 100).toFixed(2).replace(/\.00$/, ''), due: '' }, { label: 'Final payment', amount: ((t - dep) / 100).toFixed(2).replace(/\.00$/, ''), due: '' }];
	}
	const orderFor = (n) => data.orders.filter((o) => o.bespoke_stage === n).pop();
	const linksOpen = $derived(['Approved', 'In Production', 'Completed'].includes(r.status));
	const DESIGN = [['style', 'Style'], ['style_note', 'In their words'], ['occasion_note', 'About the occasion'], ['length', 'Length'], ['neckline', 'Neckline'], ['sleeves', 'Sleeves'], ['fit', 'Fit'], ['details', 'Details'], ['shape_note', 'More on the design'], ['fabric', 'Fabric'], ['color', 'Colour'], ['fabric_note', 'Fabric and colour'], ['image_links', 'Image links'], ['measure_choice', 'Measurements'], ['delivery_date', 'Preferred delivery'], ['timing_note', 'Timing'], ['notes', 'Notes']];
	const val = (v) => (Array.isArray(v) ? v.join(', ') : v);
</script>

<div class="ad-bar">
	<h1>{r.ref}: {r.name}</h1>
	<span class={['ad-badge', r.status === 'New Request' && 'ad-badge--hot']}>{r.status}</span>
</div>
{#if form?.message}<p class="ad-box ad-err" role="alert">{form.message}</p>{:else if form?.warning}<p class="ad-box ad-warn" role="alert">{form.warning}</p>{:else if form?.done}<p class="ad-ok" role="status">{form.done}</p>{/if}
{#if !data.mailConfigured}<p class="ad-box ad-warn">Email is not configured on this server. Customer messages cannot be sent until SMTP is set up.</p>{/if}
{#if !data.payments}<p class="ad-box ad-warn">No payment provider is connected, so payment links cannot be paid yet.</p>{/if}

<div class="ad-cols ad-cols--wide">
	<div>
		<div class="ad-box">
			<h2>Customer</h2>
			<dl class="ad-dl">
				<dt>Email</dt><dd><a href="mailto:{r.email}">{r.email}</a></dd>
				{#if r.phone}<dt>Phone</dt><dd>{r.phone}</dd>{/if}
				<dt>Country</dt><dd>{r.country_name}</dd>
				<dt>Prefers</dt><dd>{r.contact_pref}</dd>
				<dt>Received</dt><dd>{when(r.created_at)}</dd>
				{#if r.user_id}<dt>Account</dt><dd>Signed in when sending</dd>{/if}
			</dl>
		</div>
		<div class="ad-box">
			<h2>The request</h2>
			<dl class="ad-dl">
				<dt>Occasion</dt><dd>{r.occasion}</dd>
				{#if r.event_date}<dt>Event date</dt><dd>{date(r.event_date)}</dd>{/if}
				{#if r.budget}<dt>Budget</dt><dd>{r.budget}</dd>{/if}
				{#each DESIGN as [k, l]}{#if d[k] && val(d[k])}<dt>{l}</dt><dd>{val(d[k])}</dd>{/if}{/each}
			</dl>
		</div>
		<div class="ad-box">
			<h2>Measurements <small class="ad-quiet">(private)</small></h2>
			{#if Object.keys(r.measurements || {}).length}
				<dl class="ad-dl">{#each Object.entries(r.measurements) as [k, v]}<dt>{data.labels[k] || k}</dt><dd>{v} {r.units}</dd>{/each}</dl>
			{:else}<p class="ad-quiet">None given.</p>{/if}
		</div>
		<div class="ad-box">
			<h2>Reference images <small class="ad-quiet">(private)</small></h2>
			{#if data.images.length}
				<div class="ad-imgs">{#each data.images as im}<a href="/admin/bespoke/image/{im.id}" target="_blank" title={im.name}><img src="/admin/bespoke/image/{im.id}" alt={im.name} loading="lazy" /></a>{/each}</div>
			{:else}<p class="ad-quiet">No images.</p>{/if}
		</div>
		<div class="ad-box">
			<h2>History and notes</h2>
			<form class="ad-form" method="POST" action="?/note" use:enhance style="margin-bottom:14px"><label class="ad-field"><span>Internal note (only the team sees it)</span><textarea name="note" style="min-height:60px"></textarea></label><div><button class="ad-btn ad-btn--line ad-btn--small">Add note</button></div></form>
			<ul class="ad-events">{#each data.events as e}<li class={e.kind === 'note' ? 'ad-note' : ''}><small class="ad-quiet">{when(e.created_at)}{e.author ? `, ${e.author}` : ''}</small><br />{e.detail}</li>{/each}</ul>
		</div>
	</div>
	<div>
		<form class="ad-box ad-form" method="POST" action="?/status" use:enhance>
			<h2>Status</h2>
			<select class="ad-in" name="status" bind:value={status}>{#each data.statuses as s}<option value={s}>{s}</option>{/each}</select>
			<label class="ad-check"><input type="checkbox" name="email" value="yes" bind:checked={email} /> Email the customer</label>
			{#if email && data.copy[status]}
				<label class="ad-field"><span>Message (empty: the standard text below)</span><textarea name="message" placeholder={data.copy[status][1]}></textarea></label>
			{/if}
			<div><button class="ad-btn">Save status</button></div>
		</form>

		<form class="ad-box ad-form" method="POST" action="?/quote" use:enhance>
			<h2>Quotation</h2>
			<div class="ad-tools"><label class="ad-field" style="flex:1"><span>Total ({data.currency})</span><input name="total" inputmode="decimal" bind:value={total} placeholder="3000.00" /></label><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={split} style="align-self:end">Split: {data.conf.deposit}% deposit</button></div>
			<small class="ad-quiet">Enter amounts without thousands separators, for example 3000 or 3000.50.</small>
			<label class="ad-field"><span>Message to the customer</span><textarea name="summary" bind:value={summary} placeholder="Here is our proposal for your dress."></textarea></label>
			{#each stages as s, i}
				<div class="ad-item">
					<div class="ad-grid2">
						<label class="ad-field"><span>Payment</span><input bind:value={s.label} /></label>
						<label class="ad-field"><span>Amount</span><input inputmode="decimal" bind:value={s.amount} disabled={data.paid.includes(i)} /></label>
						<label class="ad-field"><span>Due (optional)</span><input type="date" bind:value={s.due} /></label>
					</div>
					{#if !data.paid.includes(i)}<button class="ad-link ad-link--danger" type="button" onclick={() => stages.splice(i, 1)}>Remove</button>{:else}<small class="ad-ok">Paid</small>{/if}
				</div>
			{/each}
			<p><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => stages.push({ label: stages.length ? 'Payment' : 'Deposit', amount: '', due: '' })}>Add a payment</button></p>
			{#if stages.length}<p class={sum !== bespokeAmount(total, data.currency) ? 'ad-err' : 'ad-quiet'}>Payments add up to {money(sum, data.currency)}</p>{/if}
			<input type="hidden" name="stages" value={JSON.stringify(stages)} />
			<div class="ad-tools">
				<button class="ad-btn ad-btn--line" name="send" value="no">Save</button>
				<button class="ad-btn" name="send" value="yes">Save and email the proposal</button>
			</div>
			<small class="ad-quiet">A successfully sent proposal also sets the status to Proposal Sent.</small>
		</form>

		{#if r.quote?.stages?.length}
			<div class="ad-box">
				<h2>Payment links</h2>
				{#if !linksOpen}<p class="ad-quiet">Payment links open once the request is Approved.</p>{/if}
				<table class="ad-table">
					<tbody>
						{#each r.quote.stages as s, i}
							{@const o = orderFor(i)}
							<tr>
								<td>{s.label}<br /><small class="ad-quiet">{money(s.amount, r.quote.currency)}{s.due ? `, due ${date(s.due)}` : ''}</small></td>
								<td>
									{#if data.paid.includes(i)}<span class="ad-ok">Paid</span>{#if o} (<a href="/admin/orders/{o.id}">{o.number}</a>){/if}
									{:else}
										{#if o?.status === 'pending'}<small class="ad-quiet">Link {o.number} created</small><br />{/if}
										<form method="POST" action="?/link" use:enhance><input type="hidden" name="stage" value={i} /><button class="ad-btn ad-btn--small" disabled={!linksOpen || !data.payments}>{o?.status === 'pending' ? 'Send again' : 'Send payment link'}</button></form>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}

		<form class="ad-box ad-form" method="POST" action="?/delete" onsubmit={(e) => { if (!confirm('Delete this request, its measurements and images?')) e.preventDefault(); }}>
			<h2>Delete</h2>
			<p class="ad-quiet">Deletes the request with its measurements and images, for good. Closed requests are deleted automatically after {data.conf.retentionMonths} months.</p>
			<label class="ad-field"><span>Type DELETE to confirm</span><input name="confirm" autocomplete="off" /></label>
			<div><button class="ad-btn ad-btn--line ad-btn--small">Delete the request</button></div>
		</form>
	</div>
</div>
