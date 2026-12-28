<script>
	import { enhance } from '$app/forms';
	import MenuItems from '$lib/admin/MenuItems.svelte';
	let { data, form } = $props();
	const start = () => structuredClone(data.menus);
	let menus = $state(start());
	const HELP = { primary: 'Top items with groups open a large menu. A link to an empty collection is hidden until it has products.', care: 'Footer column, and the side menu on customer care pages.', brand: 'Footer column.', legal: 'Footer column, and the side menu on legal pages.', suggestions: 'Shown in the search panel before anything is typed.' };
</script>

<h1>Menus</h1>
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{/if}
{#each menus as m}
	<form class="ad-box ad-form" method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })}>
		<input type="hidden" name="key" value={m.key} />
		<div class="ad-bar" style="margin:0"><h2 style="margin:0">{m.key === 'primary' ? 'Main menu' : m.key === 'suggestions' ? 'Search suggestions' : 'Footer: ' + m.name}</h2><button class="ad-btn ad-btn--small">Save</button></div>
		<p class="ad-quiet">{HELP[m.key]}{form?.saved === m.key ? ' Saved.' : ''}</p>
		{#if !['primary', 'suggestions'].includes(m.key)}
			<div class="ad-grid2" style="max-width:640px">
				<label class="ad-field"><span>Heading</span><input name="name" bind:value={m.name} /></label>
				<label class="ad-field"><span>Arabic heading</span><input name="ar_name" bind:value={m.ar_name} dir="rtl" /></label>
			</div>
		{:else}<input type="hidden" name="name" value={m.name} /><input type="hidden" name="ar_name" value={m.ar_name} />{/if}
		<MenuItems bind:items={m.items} max={m.key === 'primary' ? 3 : 1} />
		<input type="hidden" name="items" value={JSON.stringify(m.items)} />
	</form>
{/each}
