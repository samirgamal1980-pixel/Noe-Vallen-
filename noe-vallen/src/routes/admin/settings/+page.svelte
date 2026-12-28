<script>
	import { enhance } from '$app/forms';
	import ImagePicker from '$lib/admin/ImagePicker.svelte';
	let { data, form } = $props();
	const start = () => structuredClone(data);
	const d = start();
	let site = $state({
		...d.s.site,
		stories: d.s.site.stories.map((story) => ({ ...story, translations: { ar: { ...(story.translations?.ar || {}) } } }))
	});
	let ship = $state({
		countries: d.s.shipping.countries.join(', '),
		rates: d.s.shipping.rates.map((r) => ({
			...r,
			arName: r.translations?.ar?.name || '',
			arNote: r.translations?.ar?.note || '',
			price: (r.price / 100).toString(),
			free_over: r.free_over == null ? '' : (r.free_over / 100).toString(),
			countries: (r.countries || []).join(', ')
		}))
	});
	let colours = $state(d.colours);
	const keep = () => async ({ update }) => update({ reset: false });
	const msg = (k) => (form?.saved === k ? 'Saved.' : '');
	const CL = { ivory: 'Ivory (page)', beige: 'Beige', ink: 'Charcoal (text)', taupe: 'Taupe', taupe_text: 'Taupe text', white: 'White', champagne: 'Champagne', stone: 'Stone', error: 'Error' };
</script>

<h1>Settings</h1>
{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{/if}

<form method="POST" action="?/site" use:enhance={keep}>
	<div class="ad-box ad-form">
		<div class="ad-bar" style="margin:0"><h2 style="margin:0">The shop</h2><button class="ad-btn ad-btn--small">Save</button></div>
		<p class="ad-ok">{msg('site')}</p>
		<div class="ad-grid2">
			<label class="ad-field"><span>Name in the header and footer</span><input name="wordmark" value={site.wordmark} /></label>
			<label class="ad-field"><span>Description for search engines</span><input name="seo_description" value={site.seo_description} /></label>
			<label class="ad-field"><span>Arabic description for search engines</span><input name="ar_seo_description" value={site.translations?.ar?.seo_description || ''} dir="rtl" /></label>
			<label class="ad-field"><span>Shop name in emails</span><input name="store_name" value={site.store.name} /></label>
			<label class="ad-field"><span>Shop email (also receives notices when nothing else is set)</span><input name="store_email" type="email" value={site.store.email} /></label>
			<label class="ad-field"><span>Phone</span><input name="store_phone" value={site.store.phone} /></label>
			<label class="ad-field"><span>Address, for email footers</span><input name="store_address" value={site.store.address} placeholder="[Street, postcode, city, country]" /></label>
			<label class="ad-field"><span>Catalog base currency</span><input name="currency" value={site.currency} maxlength="3" readonly /><small>Changing the base requires a price-conversion migration. Customers choose their currency in the storefront.</small></label>
			<label class="ad-field"><span>Number format</span><select name="locale" value={site.locale}><option value="en-IE">€1,234.50</option><option value="nl-NL">€ 1.234,50</option><option value="de-DE">1.234,50 €</option><option value="fr-FR">1 234,50 €</option><option value="en-GB">£1,234.50 style</option><option value="en-US">$1,234.50 style</option></select></label>
		</div>
		<ImagePicker bind:value={site.logo} label="Logo instead of the name (optional)" folder="brand" />
		<input type="hidden" name="logo" value={JSON.stringify(site.logo)} />
		<div class="ad-grid2">
			<label class="ad-field"><span>Instagram link</span><input name="instagram" value={site.instagram} /></label>
			<label class="ad-field"><span>Pinterest link</span><input name="pinterest" value={site.pinterest} /></label>
			<label class="ad-field"><span>TikTok link</span><input name="tiktok" value={site.tiktok} /></label>
		</div>
		<h3>Colours</h3>
		<div class="ad-grid2" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">{#each Object.entries(site.colours) as [k, v]}<label class="ad-field"><span>{CL[k] || k}</span><input type="color" name="c_{k}" value={v} /></label>{/each}</div>
		<h3>Announcement bar</h3>
		<label class="ad-check"><input type="checkbox" name="announce_show" checked={site.announce_show} /> Show the announcement</label>
		<div class="ad-grid2">
			<label class="ad-field"><span>Text</span><input name="announce_text" value={site.announce_text} /></label>
			<label class="ad-field"><span>Arabic text</span><input name="ar_announce_text" value={site.translations?.ar?.announce_text || ''} dir="rtl" /></label>
			<label class="ad-field"><span>Link</span><input name="announce_link" value={site.announce_link} /></label>
		</div>
		<h3>Beside the main menu</h3>
		<p class="ad-quiet">A photograph with a short story in the large menu. "Menu item" is the top item it belongs to, such as Women.</p>
		{#each site.stories as st, i}
			<div class="ad-item">
				<div class="ad-grid2">
					<label class="ad-field"><span>Menu item</span><input bind:value={st.item} /></label>
					<label class="ad-field"><span>Title</span><input bind:value={st.title} /></label>
					<label class="ad-field"><span>Text</span><input bind:value={st.text} /></label>
					<label class="ad-field"><span>Link text</span><input bind:value={st.cta} /></label>
					<label class="ad-field"><span>Arabic title</span><input bind:value={st.translations.ar.title} dir="rtl" /></label>
					<label class="ad-field"><span>Arabic text</span><input bind:value={st.translations.ar.text} dir="rtl" /></label>
					<label class="ad-field"><span>Arabic link text</span><input bind:value={st.translations.ar.cta} dir="rtl" /></label>
					<label class="ad-field"><span>Link</span><input bind:value={st.link} /></label>
				</div>
				<ImagePicker bind:value={st.image} label="Photograph" folder="brand" />
			</div>
		{/each}
		<input type="hidden" name="stories" value={JSON.stringify(site.stories)} />
		<h3>Products</h3>
		<label class="ad-check"><input type="checkbox" name="quick_add" checked={site.quick_add} /> Quick add on product cards</label>
		<div class="ad-grid2">
			<label class="ad-field"><span>Delivery note in the bag</span><input name="delivery_note" value={site.delivery_note} /></label>
			<label class="ad-field"><span>Arabic delivery note</span><input name="ar_delivery_note" value={site.translations?.ar?.delivery_note || ''} dir="rtl" /></label>
			<label class="ad-field"><span>Say "only N left" from</span><input name="low_stock" type="number" min="0" value={site.low_stock} /></label>
		</div>
		<div class="ad-grid2">
			<label class="ad-field"><span>Filters on collection pages, one per line: Label: key</span><textarea name="filters">{site.filters.map((x) => `${x.label}: ${x.key}`).join('\n')}</textarea><small>Colour and size come first by themselves. The key matches the filter fields on each product.</small></label>
			<label class="ad-field"><span>Arabic filter labels, in the same order</span><textarea name="ar_filters" dir="rtl">{site.filters.map((x) => site.translations?.ar?.filters?.[x.key] || '').join('\n')}</textarea></label>
		</div>
		<div class="ad-grid2">
			<label class="ad-field"><span>Size table, women (columns split with |)</span><textarea name="sizes_women" style="font-family:monospace">{site.sizes_women}</textarea></label>
			<label class="ad-field"><span>Arabic size table, women</span><textarea name="ar_sizes_women" style="font-family:monospace" dir="rtl">{site.translations?.ar?.sizes_women || ''}</textarea></label>
			<label class="ad-field"><span>Size table, men</span><textarea name="sizes_men" style="font-family:monospace">{site.sizes_men}</textarea></label>
			<label class="ad-field"><span>Arabic size table, men</span><textarea name="ar_sizes_men" style="font-family:monospace" dir="rtl">{site.translations?.ar?.sizes_men || ''}</textarea></label>
		</div>
		<div class="ad-grid2">
			<label class="ad-field"><span>Note under the size tables</span><input name="sizes_note" value={site.sizes_note} /></label>
			<label class="ad-field"><span>Arabic note under the size tables</span><input name="ar_sizes_note" value={site.translations?.ar?.sizes_note || ''} dir="rtl" /></label>
		</div>
		<h3>Cookies and demo</h3>
		<label class="ad-check"><input type="checkbox" name="cookie_banner" checked={site.cookie_banner} /> Show the cookie banner (turn off if a consent tool shows its own)</label>
		<div class="ad-grid2">
			<label class="ad-field"><span>Cookie banner text</span><textarea name="cookie_text">{site.cookie_text}</textarea></label>
			<label class="ad-field"><span>Arabic cookie banner text</span><textarea name="ar_cookie_text" dir="rtl">{site.translations?.ar?.cookie_text || ''}</textarea></label>
		</div>
		<label class="ad-check"><input type="checkbox" name="show_demo" checked={site.show_demo} /> Show demo notices while demo content is in the shop</label>
		<div class="ad-grid2">
			<label class="ad-field"><span>Demo notice</span><input name="demo_notice" value={site.demo_notice} /></label>
			<label class="ad-field"><span>Arabic demo notice</span><input name="ar_demo_notice" value={site.translations?.ar?.demo_notice || ''} dir="rtl" /></label>
		</div>
		<div><button class="ad-btn">Save</button></div>
	</div>
</form>

<form method="POST" action="?/shipping" use:enhance={keep}>
	<div class="ad-box ad-form">
		<div class="ad-bar" style="margin:0"><h2 style="margin:0">Delivery</h2><button class="ad-btn ad-btn--small">Save</button></div>
		<p class="ad-ok">{msg('shipping')}</p>
		<label class="ad-field"><span>Countries you deliver to (two-letter codes)</span><input name="countries" bind:value={ship.countries} /></label>
		{#each ship.rates as r, i}
			<div class="ad-item">
				<div class="ad-grid2">
					<label class="ad-field"><span>Method</span><input bind:value={r.name} /></label>
					<label class="ad-field"><span>Note, such as the delivery time</span><input bind:value={r.note} /></label>
					<label class="ad-field"><span>Arabic method name</span><input bind:value={r.arName} dir="rtl" /></label>
					<label class="ad-field"><span>Arabic delivery note</span><input bind:value={r.arNote} dir="rtl" /></label>
					<label class="ad-field"><span>Price ({site.currency})</span><input bind:value={r.price} inputmode="decimal" /></label>
					<label class="ad-field"><span>Free from an order of (optional)</span><input bind:value={r.free_over} inputmode="decimal" /></label>
					<label class="ad-field"><span>Only for these countries (optional)</span><input bind:value={r.countries} placeholder="NL, BE" /></label>
				</div>
				<button class="ad-link ad-link--danger" type="button" onclick={() => ship.rates.splice(i, 1)}>Remove</button>
			</div>
		{/each}
		<p><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => ship.rates.push({ id: '', name: '', note: '', arName: '', arNote: '', price: '0', free_over: '', countries: '' })}>Add a method</button></p>
		<input type="hidden" name="rates" value={JSON.stringify(ship.rates)} />
	</div>
</form>

<form method="POST" action="?/bespoke" use:enhance={keep} id="bespoke">
	<div class="ad-box ad-form">
		<div class="ad-bar" style="margin:0"><h2 style="margin:0">Atelier desk</h2><button class="ad-btn ad-btn--small">Save</button></div>
		<p class="ad-ok">{msg('bespoke')}</p>
		<div class="ad-grid2">
			<label class="ad-field"><span>New requests are announced to</span><input name="teamEmail" type="email" value={d.s.bespoke.teamEmail} /></label>
			<label class="ad-field"><span>Contact form messages go to</span><input name="contactEmail" type="email" value={d.s.bespoke.contactEmail} /></label>
			<label class="ad-field"><span>Deposit, % of the total</span><input name="deposit" type="number" min="1" max="100" value={d.s.bespoke.deposit} /></label>
			<label class="ad-field"><span>Delete closed requests after, months</span><input name="retentionMonths" type="number" min="1" max="120" value={d.s.bespoke.retentionMonths} /></label>
		</div>
		<p class="ad-label">Offer to email the customer when the status becomes</p>
		{#each data.statuses as s}<label class="ad-check"><input type="checkbox" name="n_{s}" checked={!!d.s.bespoke.notify[s]} /> {s}</label>{/each}
	</div>
</form>

<form method="POST" action="?/colours" use:enhance={keep}>
	<div class="ad-box ad-form">
		<div class="ad-bar" style="margin:0"><h2 style="margin:0">Product colours</h2><button class="ad-btn ad-btn--small">Save</button></div>
		<p class="ad-quiet">The swatch for each colour name used on variants. {msg('colours')}</p>
		<table class="ad-table ad-vars"><tbody>
			{#each colours as c, i}<tr><td><input class="ad-in" bind:value={c.name} aria-label="Name" /></td><td><input type="color" bind:value={c.hex} aria-label="Swatch" /></td><td><button class="ad-link ad-link--danger" type="button" onclick={() => colours.splice(i, 1)}>Remove</button></td></tr>{/each}
		</tbody></table>
		<p><button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => colours.push({ name: '', hex: '#B9AF9F' })}>Add a colour</button></p>
		<input type="hidden" name="rows" value={JSON.stringify(colours)} />
	</div>
</form>
