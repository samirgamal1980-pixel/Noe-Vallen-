<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ImagePicker from '$lib/admin/ImagePicker.svelte';
	let { data, form } = $props();
	const start = () => structuredClone(data.p);
	let p = $state(start());
	let ar = $state({ ...(p.translations?.ar || {}) });
</script>

<form method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })}>
	<div class="ad-bar"><h1>{p.id ? p.title : 'New story'}</h1><div class="ad-tools">{#if p.id}<a class="ad-btn ad-btn--line" href="/journal/{p.slug}" target="_blank">View</a>{/if}<button class="ad-btn">Save</button></div></div>
	{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if form?.saved || page.url.searchParams.has('saved')}<p class="ad-ok" role="status">Saved.</p>{/if}
	<div class="ad-cols ad-cols--wide">
		<div class="ad-box ad-form">
			<label class="ad-field"><span>Title</span><input name="title" bind:value={p.title} required /></label>
			<label class="ad-field"><span>Introduction</span><textarea name="excerpt" bind:value={p.excerpt}></textarea></label>
			<label class="ad-field"><span>Story</span><textarea class="ad-rich" name="body" style="min-height:420px" bind:value={p.body}></textarea><small>HTML: &lt;h2&gt;, &lt;p&gt;, &lt;a href="…"&gt;, &lt;blockquote&gt;, lists.</small></label>
			<h2>Arabic translation</h2>
			<p class="ad-quiet">Leave a field blank to show its English version on the Arabic storefront.</p>
			<label class="ad-field"><span>Title</span><input name="ar_title" bind:value={ar.title} dir="rtl" /></label>
			<label class="ad-field"><span>Introduction</span><textarea name="ar_excerpt" bind:value={ar.excerpt} dir="rtl"></textarea></label>
			<label class="ad-field"><span>Story</span><textarea class="ad-rich" name="ar_body" style="min-height:420px" bind:value={ar.body} dir="rtl"></textarea></label>
		</div>
		<div class="ad-box ad-form">
			<label class="ad-field"><span>Status</span><select name="status" bind:value={p.status}><option value="published">Published</option><option value="draft">Draft</option></select></label>
			<label class="ad-field"><span>Date</span><input type="date" name="day" bind:value={p.published_at} /><small>A future date publishes it then.</small></label>
			<label class="ad-field"><span>Address</span><input name="slug" bind:value={p.slug} /><small>/journal/{p.slug || '…'}</small></label>
			<ImagePicker bind:value={p.cover} label="Cover photograph" folder="journal" />
			<input type="hidden" name="cover" value={JSON.stringify(p.cover)} />
		</div>
	</div>
</form>
{#if p.id}<form method="POST" action="?/delete" onsubmit={(e) => { if (!confirm('Delete this story?')) e.preventDefault(); }}><button class="ad-link ad-link--danger">Delete this story</button></form>{/if}
