<script>
	import { enhance } from '$app/forms';
	import StorefrontSlotEditor from '$lib/admin/StorefrontSlotEditor.svelte';
	import { STOREFRONT_LAYOUTS } from '$lib/storefront-layouts.js';
	import { withDefaults, itemDefaults } from '$lib/sections/schema.js';
	import { sectionTranslationEditorValues } from '$lib/localization.js';
	let { data, form } = $props();
	const uid = () => Math.random().toString(36).slice(2, 10);
	const layouts = $state(Object.fromEntries(Object.entries(STOREFRONT_LAYOUTS).map(([key, definition]) => {
		const slots = Object.fromEntries(definition.slots.map(({ id }) => {
			const saved = data.layouts[key]?.[id] || {};
			const sections = (saved.sections || []).map((s) => ({
				...s, id: s.id || uid(), settings: withDefaults(s.type, s.settings),
				items: (s.items || []).map((item) => itemDefaults(s.type, item))
			}));
			return [id, { enabled: saved.enabled !== false, sections, ar_sections: sectionTranslationEditorValues(sections, saved.ar_sections) }];
		}));
		return [key, slots];
	})));
	let selected = $state('product');
</script>

<div class="ad-bar"><h1>Shop page layouts</h1><a class="ad-btn ad-btn--line" href="/admin/pages">All pages</a></div>
<p class="ad-quiet">Control optional content and add sections around built-in shop pages. Changes apply to every page of the selected type. Essential shopping and account functions remain available.</p>
{#if data.visibilityEnabled}<p class="ad-quiet">Hiding an added product or collection section also hides its collections and products throughout the shop.</p>
{:else}<p class="ad-err" role="status">Website-wide hiding is not enabled; hiding a section affects only this layout.</p>{/if}
<label class="ad-field" style="max-width:400px"><span>Shop page type</span>
	<select bind:value={selected}>{#each Object.entries(STOREFRONT_LAYOUTS) as [key, definition]}<option value={key}>{definition.title}</option>{/each}</select>
</label>
{#if form?.message}<p class="ad-box ad-err" role="alert">{form.message}</p>{/if}
{#if form?.saved === selected}<p class="ad-ok" role="status">Saved.</p>{/if}
{#key selected}
	<form method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })}>
		<input type="hidden" name="layout" value={selected} />
		<input type="hidden" name="slots" value={JSON.stringify(layouts[selected])} />
		{#each STOREFRONT_LAYOUTS[selected].slots as definition (definition.id)}
			<StorefrontSlotEditor bind:slot={layouts[selected][definition.id]} {definition} cats={data.cats} />
		{/each}
		<button class="ad-btn" type="submit">Save {STOREFRONT_LAYOUTS[selected].title}</button>
	</form>
{/key}
