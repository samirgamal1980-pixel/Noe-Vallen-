<script>
	import { money, date } from '$lib/util.js';
	let { data } = $props();
</script>

<h2>Bespoke requests</h2>
{#each data.requests as r}
	<section id={r.ref} style="display:grid;gap:10px;padding-block:20px;border-top:1px solid var(--line)">
		<p><b style="font-weight:550">{r.ref}</b> <span class="badge">{r.status}</span></p>
		<p class="small quiet">Sent {date(r.created_at)}. {r.occasion}{r.style.length ? `: ${r.style.join(', ')}` : ''}.</p>
		{#if r.measurements.length}<p class="small">Your measurements: {r.measurements.map(([l, v]) => `${l} ${v}`).join(', ')}</p>{/if}
		{#if r.stages.length}
			<table class="rows">
				<tbody>
					{#each r.stages as s}
						<tr><td>{s.label}{s.due ? `, due ${date(s.due)}` : ''}</td><td>{money(s.amount, s.currency)}</td><td>{#if s.paid}Paid{:else if s.link}<a href={s.link}>Pay now</a>{:else}<span class="quiet">Not due yet</span>{/if}</td></tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</section>
{:else}
	<p class="quiet">No bespoke requests yet.</p>
	<p><a class="btn" href="/bespoke-request">Begin your bespoke request</a></p>
{/each}
