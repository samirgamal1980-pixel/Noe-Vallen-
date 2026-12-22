<script>
	import { enhance } from '$app/forms';
	import { date } from '$lib/util.js';
	let { data } = $props();
</script>

<h1>Reviews</h1>
<p class="ad-quiet">Reviews come only from customers who bought the piece. Publish them as they are; you can hide one, but not change its words.</p>
<nav class="ad-tabs">{#each [['pending', 'To read'], ['published', 'Published'], ['hidden', 'Hidden']] as [k, l]}<a href="?status={k}" aria-current={data.status === k ? 'page' : undefined}>{l}</a>{/each}</nav>
{#each data.rows as r (r.id)}
	<div class="ad-box">
		<p><b>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</b> {r.title || ''} <span class="ad-quiet">on <a href="/products/{r.slug}" target="_blank">{r.title === r.title ? '' : ''}{r.slug}</a>, by {r.author_name}, {date(r.created_at)}</span></p>
		<p>{r.body}</p>
		<form class="ad-tools" method="POST" action="?/set" use:enhance>
			<input type="hidden" name="id" value={r.id} />
			{#if r.status !== 'published'}<button class="ad-btn ad-btn--small" name="to" value="published">Publish</button>{/if}
			{#if r.status !== 'hidden'}<button class="ad-btn ad-btn--line ad-btn--small" name="to" value="hidden">Hide</button>{/if}
			<button class="ad-link ad-link--danger" name="to" value="delete">Delete</button>
		</form>
	</div>
{:else}<p class="ad-quiet">Nothing here.</p>{/each}
