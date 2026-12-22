<script>
	import ImagePicker from './ImagePicker.svelte';
	/** One setting of a section, built from the schema. */
	let { f, value = $bindable(), cats = [] } = $props();
	const id = 'f' + Math.random().toString(36).slice(2, 9);
</script>

{#if f.type === 'image'}
	<ImagePicker bind:value label={f.label} help={f.help || ''} folder="pages" />
{:else if f.type === 'bool'}
	<label class="ad-check"><input type="checkbox" bind:checked={value} /> {f.label}</label>
{:else}
	<div class="ad-field">
		<label for={id}>{f.label}</label>
		{#if f.type === 'select'}
			<select {id} bind:value>{#each Object.entries(f.options) as [k, l]}<option value={k}>{l}</option>{/each}</select>
		{:else if f.type === 'category'}
			<select {id} bind:value><option value="">Choose a collection</option>{#each cats as c}<option value={c.slug}>{c.label}</option>{/each}</select>
		{:else if f.type === 'number'}
			<input {id} type="number" min={f.min} max={f.max} step={f.step || 1} bind:value />
		{:else if f.type === 'textarea'}
			<textarea {id} bind:value></textarea>
		{:else if f.type === 'rich'}
			<textarea {id} class="ad-rich" bind:value></textarea>
			<small>Simple HTML: &lt;p&gt;, &lt;a href="…"&gt;, &lt;em&gt;, &lt;strong&gt;, lists.</small>
		{:else}
			<input {id} type="text" bind:value placeholder={f.type === 'link' ? '/collections/new-arrivals or https://…' : ''} />
		{/if}
		{#if f.help}<small>{f.help}</small>{/if}
	</div>
{/if}
