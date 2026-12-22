<script>
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { src } from '$lib/img.js';
	let { data, form } = $props();
	let busy = $state('');
	async function upload(e) {
		const files = [...e.currentTarget.files];
		e.currentTarget.value = '';
		for (const [i, file] of files.entries()) {
			busy = `Uploading ${i + 1} of ${files.length}…`;
			const body = new FormData();
			body.set('file', file);
			const r = await fetch('/admin/media/upload', { method: 'POST', body });
			if (!r.ok) busy = (await r.json().catch(() => ({}))).message || 'An upload failed.';
		}
		if (busy.startsWith('Uploading')) busy = '';
		invalidateAll();
	}
</script>

<div class="ad-bar"><h1>Photographs</h1><label class="ad-btn" style="cursor:pointer">Upload<input class="vh" type="file" accept="image/*" multiple onchange={upload} /></label></div>
<p class="ad-quiet">Each photograph is stored in several sizes, so pages load the right one for each screen. Describe what it shows for people who cannot see it.</p>
{#if busy}<p role="status">{busy}</p>{/if}
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{/if}
<div class="ad-lib" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
	{#each data.rows as m (m.id)}
		<div class="ad-box" style="padding:8px;margin:0;display:grid;gap:6px">
			<a href={src(m, 2400)} target="_blank"><img src={src(m, 540)} alt={m.alt} loading="lazy" style="width:100%;aspect-ratio:3/4;object-fit:cover" /></a>
			<small class="ad-quiet">{m.name} · {m.width}×{m.height}{m.is_demo ? ' · demo' : ''}</small>
			<form method="POST" action="?/alt" use:enhance={() => async ({ update }) => update({ reset: false })} class="ad-tools"><input type="hidden" name="id" value={m.id} /><input class="ad-in" name="alt" value={m.alt} placeholder="Description" style="flex:1;min-width:0" aria-label="Description" /><button class="ad-link">Save</button></form>
			<form method="POST" action="?/delete" use:enhance onsubmit={(e) => { if (!confirm('Delete this photograph?')) e.preventDefault(); }}><input type="hidden" name="id" value={m.id} /><button class="ad-link ad-link--danger">Delete</button></form>
		</div>
	{/each}
</div>
