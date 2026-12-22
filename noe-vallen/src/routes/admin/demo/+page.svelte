<script>
	import { deserialize } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { date } from '$lib/util.js';
	let { data, form } = $props();
	let msg = $state('');
	let busy = $state(false);

	async function run() {
		busy = true;
		let step = 'start';
		try {
			while (step) {
				const body = new FormData();
				body.set('step', step);
				const r = deserialize(await (await fetch('?/step', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } })).text());
				if (r.type !== 'success') throw new Error(r.data?.message || 'The import stopped.');
				msg = r.data.message;
				step = r.data.next;
			}
			await invalidateAll();
		} catch (e) {
			msg = `The import stopped: ${e.message} Press the button again to continue where it left off.`;
		}
		busy = false;
	}
</script>

<h1>Demo content</h1>
<div class="ad-box">
	<p>The demo fills an empty shop so you can see every page working: 29 products with colours, sizes and stock, the collections, the home, Women, Men and bespoke pages built from sections, menus, five journal stories and computer-made photographs. Products, prices and texts are placeholders; replace them before launch.</p>
	<p>It also sets the photographs beside the main menu. Pages, menus or collections that already exist are left as they are.</p>
	{#if data.imported}<p><b>The demo was imported on {date(data.imported)}.</b> ({data.counts.products} products, {data.counts.pages} pages, {data.counts.media} photographs)</p>{/if}
	{#if !data.available}<p class="ad-err">The demo files are missing from the demo/ folder of the app.</p>{/if}
	<p><button class="ad-btn" type="button" onclick={run} disabled={busy || !data.available}>{busy ? 'Importing…' : data.imported ? 'Import again (adds what is missing)' : 'Import the demo'}</button></p>
	<p role="status">{msg}</p>
</div>
{#if data.counts.products || data.counts.pages || data.counts.media}
	<form class="ad-box" method="POST" action="?/remove" use:enhance onsubmit={(e) => { if (!confirm('Remove the demo content? This cannot be undone.')) e.preventDefault(); }}>
		<h2>Remove the demo</h2>
		<p>Removes the demo products, journal stories and photographs. Collections are removed when nothing else uses them.</p>
		<label class="ad-check"><input type="checkbox" name="pages" value="yes" /> Also delete the pages and menus the demo created. Leave this unticked if you have started editing them.</label>
		<p><button class="ad-btn ad-btn--line" type="submit">Remove the demo</button></p>
		{#if form?.removed !== undefined}<p role="status">Done. {form.removed} photographs deleted.</p>{/if}
	</form>
{/if}
