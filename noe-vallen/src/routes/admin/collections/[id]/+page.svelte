<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ImagePicker from '$lib/admin/ImagePicker.svelte';
	let { data, form } = $props();
	const start = () => structuredClone(data.c);
	let c = $state(start());
	let ar = $state({ ...(c.translations?.ar || {}) });
</script>

<form class="ad-form" method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })}>
	<div class="ad-bar"><h1>{c.id ? c.title : 'New collection'}</h1><div class="ad-tools">{#if c.id}<a class="ad-btn ad-btn--line" href="/collections/{c.slug}" target="_blank">View</a>{/if}<button class="ad-btn">Save</button></div></div>
	{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if form?.saved || page.url.searchParams.has('saved')}<p class="ad-ok" role="status">Saved.</p>{/if}
	<div class="ad-box ad-form" style="max-width:760px">
		<label class="ad-field"><span>Name</span><input name="title" bind:value={c.title} required /></label>
		<label class="ad-field"><span>Address</span><input name="slug" bind:value={c.slug} placeholder="made from the name" /><small>/collections/{c.slug || '…'}</small></label>
		<div class="ad-grid2">
			<label class="ad-field"><span>Kind</span><select name="kind" bind:value={c.kind}><option value="department">Department (Women, Men)</option><option value="category">Category (Dresses, Coats)</option><option value="collection">Curated collection</option></select></label>
			<label class="ad-field"><span>Inside</span><select name="parent" value={c.parent_id || ''}><option value="">Nothing (top level)</option>{#each data.all as x}<option value={x.id}>{x.title}</option>{/each}</select></label>
		</div>
		<label class="ad-field"><span>Introduction</span><textarea name="intro" bind:value={c.intro}></textarea><small>Shown under the name on the collection page.</small></label>
		<h2>Arabic translation</h2>
		<p class="ad-quiet">Leave a field blank to show its English version on the Arabic storefront.</p>
		<label class="ad-field"><span>Name</span><input name="ar_title" bind:value={ar.title} dir="rtl" /></label>
		<label class="ad-field"><span>Introduction</span><textarea name="ar_intro" bind:value={ar.intro} dir="rtl"></textarea></label>
		<label class="ad-field"><span>Description</span><textarea name="ar_description" bind:value={ar.description} dir="rtl"></textarea></label>
		<ImagePicker bind:value={c.image} label="Banner photograph (optional)" help="Shown wide above the collection, and in “Shop by category”." folder="collections" />
		<input type="hidden" name="image" value={JSON.stringify(c.image)} />
		<label class="ad-field"><span>Order</span><input name="sort" type="number" bind:value={c.sort} /></label>
	</div>
</form>
{#if c.id}<form method="POST" action="?/delete" onsubmit={(e) => { if (!confirm('Delete this collection? Products stay; collections inside it move up one level.')) e.preventDefault(); }}><button class="ad-link ad-link--danger">Delete this collection</button></form>{/if}
