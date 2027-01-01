<script>
	import { enhance } from '$app/forms';
	import MenuItems from '$lib/admin/MenuItems.svelte';
	import { restoreMenuItem } from '$lib/menu-visibility.js';
	let { data, form } = $props();
	const start = () => structuredClone(data.menus);
	let menus = $state(start());
	const HELP = { primary: 'Top items with groups open a large menu. A link to an empty collection is hidden until it has products.', care: 'Footer column, and the side menu on customer care pages.', brand: 'Footer column.', legal: 'Footer column, and the side menu on legal pages.', suggestions: 'Shown in the search panel before anything is typed.' };
</script>

<h1>Menus</h1>
<p class="ad-quiet">Show or hide individual links without deleting them. Save each menu to publish changes.</p>
<p class="ad-quiet">When restoring, keep nested settings or show all nested links. This changes only this menu branch, not other menus, section rules, or page and product publication statuses.</p>
{#if data.visibilityEnabled}
	<p class="ad-quiet">Hiding a menu item also hides its linked pages, descendant collections and their products throughout the shop. Essential account, checkout, privacy and terms pages stay available.</p>
{:else}
	<p class="ad-err" role="status">Website-wide hiding is not enabled. Hide currently affects menu links only.</p>
{/if}
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{/if}
{#each menus as m}
	<form class="ad-box ad-form" method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })}>
		<input type="hidden" name="key" value={m.key} />
		<div class="ad-bar" style="margin:0"><h2 style="margin:0">{m.key === 'primary' ? 'Main menu' : m.key === 'suggestions' ? 'Search suggestions' : 'Footer: ' + m.name}</h2><button class="ad-btn ad-btn--small">Save</button></div>
		<p class="ad-quiet">{HELP[m.key]}{form?.saved === m.key ? ' Saved.' : ''}</p>
		<input type="hidden" name="visibility_present" value="yes" />
		<label class="ad-check"><input type="checkbox" name="enabled" value="yes" bind:checked={m.enabled} /> Show this menu</label>
		{#if !m.enabled && m.items.length}
			<button class="ad-link" type="button" onclick={() => { m.items = m.items.map((item) => restoreMenuItem(item, true)); m.enabled = true; }}>Show menu and all its links</button>
		{/if}
		{#if !['primary', 'suggestions'].includes(m.key)}
			<div class="ad-grid2" style="max-width:640px">
				<label class="ad-field"><span>Heading</span><input name="name" bind:value={m.name} /></label>
				<label class="ad-field"><span>Arabic heading</span><input name="ar_name" bind:value={m.ar_name} dir="rtl" /></label>
			</div>
		{:else}<input type="hidden" name="name" value={m.name} /><input type="hidden" name="ar_name" value={m.ar_name} />{/if}
		<MenuItems bind:items={m.items} max={m.key === 'primary' ? 3 : 1} ancestorHidden={!m.enabled} />
		<input type="hidden" name="items" value={JSON.stringify(m.items)} />
	</form>
{/each}
