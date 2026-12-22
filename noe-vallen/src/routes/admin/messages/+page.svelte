<script>
	import { enhance } from '$app/forms';
	import { date } from '$lib/util.js';
	let { data } = $props();
</script>

<h1>Messages</h1>
<p class="ad-quiet">Messages from the contact form. Each one is also emailed to the contact address in Settings; answer by replying to that email.</p>
<nav class="ad-tabs"><a href="?" aria-current={!data.done ? 'page' : undefined}>To answer</a><a href="?done=1" aria-current={data.done ? 'page' : undefined}>Answered</a></nav>
{#each data.rows as m (m.id)}
	<div class="ad-box">
		<p><b>{m.topic || 'Message'}</b> from {m.name} &lt;<a href="mailto:{m.email}">{m.email}</a>&gt;{m.order_ref ? `, order ${m.order_ref}` : ''} <span class="ad-quiet">{date(m.created_at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></p>
		<p style="white-space:pre-line">{m.message}</p>
		<div class="ad-tools">
			<form method="POST" action="?/toggle" use:enhance><input type="hidden" name="id" value={m.id} /><button class="ad-btn ad-btn--line ad-btn--small">{m.handled ? 'Mark as not answered' : 'Mark as answered'}</button></form>
			<form method="POST" action="?/delete" use:enhance onsubmit={(e) => { if (!confirm('Delete this message?')) e.preventDefault(); }}><input type="hidden" name="id" value={m.id} /><button class="ad-link ad-link--danger">Delete</button></form>
		</div>
	</div>
{:else}<p class="ad-quiet">Nothing here.</p>{/each}
