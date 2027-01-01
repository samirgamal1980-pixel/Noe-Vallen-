<script>
	import { untrack } from 'svelte';
	import SectionEditor from './SectionEditor.svelte';
	import { sectionTranslationEditorValues } from '$lib/localization.js';
	let { slot = $bindable(), definition, cats } = $props();
	const structure = $derived(slot.sections.map((s) => `${s.id}:${s.type}:${s.items.length}`).join('|'));
	$effect(() => {
		structure;
		slot.ar_sections = untrack(() => sectionTranslationEditorValues($state.snapshot(slot.sections), $state.snapshot(slot.ar_sections)));
	});
</script>

<div class="ad-box">
	<h2>{definition.label}</h2>
	{#if definition.optional}
		<label class="ad-check"><input type="checkbox" bind:checked={slot.enabled} /> Show this built-in section</label>
	{:else}
		<p class="ad-quiet">Essential content stays available.</p>
	{/if}
	<p class="ad-quiet">Additional sections {definition.id === 'top' ? 'appear here before the page content' : 'appear after this area'}, even if the built-in section is hidden.</p>
	<SectionEditor bind:sections={slot.sections} {cats} />
	{#if slot.sections.length}
		<details style="margin-top:16px">
			<summary>Arabic section translations</summary>
			<SectionEditor bind:sections={slot.ar_sections} {cats} translationsOnly={true} />
		</details>
	{/if}
</div>
