<script>
	import { src } from '$lib/img.js';
	/** value: a media object { id, path, width, height, widths, alt } or null */
	let { value = $bindable(null), label = 'Photograph', help = '', folder = 'library', onpick = null } = $props();
	let open = $state(false);
	let list = $state([]);
	let q = $state('');
	let busy = $state(false);
	let err = $state('');
	let dlg = $state();

	async function load() {
		const r = await fetch('/admin/media/list?q=' + encodeURIComponent(q));
		list = r.ok ? await r.json() : [];
	}
	function choose() {
		open = true;
		dlg.showModal();
		load();
	}
	function pick(m) {
		const v = { id: m.id, path: m.path, width: m.width, height: m.height, widths: m.widths, alt: m.alt };
		if (onpick) onpick(v);
		else value = v;
		if (dlg.open) dlg.close();
	}
	async function upload(e) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file) return;
		busy = true;
		err = '';
		const body = new FormData();
		body.set('file', file);
		body.set('folder', folder);
		const r = await fetch('/admin/media/upload', { method: 'POST', body });
		const j = await r.json().catch(() => ({}));
		busy = false;
		if (!r.ok) return (err = j.message || 'The upload failed.');
		pick(j);
	}
</script>

<div class="ad-field">
	<span>{label}</span>
	<div class="ad-pick">
		{#if value?.path}<img src={src(value, 540)} alt="" />{/if}
		<button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={choose}>{value?.path ? 'Change' : 'Choose'}</button>
		<label class="ad-btn ad-btn--line ad-btn--small" style="cursor:pointer">{busy ? 'Uploading…' : 'Upload'}<input type="file" accept="image/*" class="vh" onchange={upload} disabled={busy} /></label>
		{#if value?.path}<button class="ad-link ad-link--danger" type="button" onclick={() => (value = null)}>Remove</button>{/if}
	</div>
	{#if help}<small>{help}</small>{/if}
	{#if err}<small class="ad-err">{err}</small>{/if}
</div>

<dialog class="ad-modal" bind:this={dlg} onclose={() => (open = false)}>
	{#if open}
		<div class="ad-bar"><h2 style="margin:0">Photographs</h2><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => dlg.close()}>Close</button></div>
		<p><input class="ad-in" type="search" placeholder="Search by name or description" bind:value={q} oninput={load} /></p>
		<div class="ad-lib">
			{#each list as m (m.id)}
				<button type="button" onclick={() => pick(m)} title={m.alt || m.name}><img src={src(m, 540)} alt={m.alt} loading="lazy" /><small>{m.name}</small></button>
			{:else}
				<p class="ad-quiet">No photographs yet. Use Upload.</p>
			{/each}
		</div>
	{/if}
</dialog>
