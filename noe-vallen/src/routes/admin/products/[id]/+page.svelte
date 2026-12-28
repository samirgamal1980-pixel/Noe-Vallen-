<script>
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ImagePicker from '$lib/admin/ImagePicker.svelte';
	import { src } from '$lib/img.js';

	let { data, form } = $props();
	const init = () => structuredClone({ p: data.p, images: data.images, variants: data.variants, categories: data.categories, look: data.look, related: data.related });
	const s = init();
	let p = $state(s.p);
	let ar = $state({ ...(p.translations?.ar || {}), detailsText: (p.translations?.ar?.details || []).join('\n') });
	let images = $state(s.images);
	let variants = $state(s.variants);
	let categories = $state(s.categories);
	let look = $state(s.look);
	let related = $state(s.related);
	let saved = $state(page.url.searchParams.has('saved'));
	let gen = $state({ colours: '', sizes: 'XS, S, M, L, XL' });
	const attr = (k) => [].concat(p.attributes?.[k] || []).join(', ');
	const colourNames = $derived([...new Set(variants.map((v) => v.colour).filter(Boolean))]);
	const extra = $derived(JSON.stringify({ images, variants, categories, look, related }));

	function makeAll() {
		const cs = gen.colours.split(',').map((x) => x.trim()).filter(Boolean);
		const ss = gen.sizes.split(',').map((x) => x.trim()).filter(Boolean);
		const have = new Set(variants.map((v) => (v.colour + '|' + v.size).toLowerCase()));
		for (const c of cs.length ? cs : ['']) for (const sz of ss.length ? ss : ['']) if (!have.has((c + '|' + sz).toLowerCase())) variants.push({ id: null, colour: c, ar_colour: '', size: sz, sku: '', price: '', cost_price: '', stock: 0 });
	}
	function move(list, i, d) {
		const j = i + d;
		if (j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]];
	}
	const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
</script>

<form method="POST" action="?/save" use:enhance={() => async ({ result, update }) => { await update({ reset: false }); saved = result.type === 'success'; }}>
	<div class="ad-bar">
		<h1>{p.id ? p.title : 'New product'}</h1>
		<div class="ad-tools">
			{#if p.id}<a class="ad-btn ad-btn--line" href="/products/{p.slug}" target="_blank">View</a>{/if}
			<button class="ad-btn" type="submit">Save</button>
		</div>
	</div>
	{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if saved}<p class="ad-ok" role="status">Saved.</p>{/if}
	<input type="hidden" name="extra" value={extra} />
	<div class="ad-cols ad-cols--wide">
		<div>
			<div class="ad-box ad-form">
				<label class="ad-field"><span>Name</span><input name="title" bind:value={p.title} required /></label>
				<label class="ad-field"><span>Line under the price</span><input name="summary" bind:value={p.summary} /></label>
				<label class="ad-field"><span>Description</span><textarea class="ad-rich" name="description" bind:value={p.description}></textarea><small>HTML: &lt;p&gt;, &lt;em&gt;, lists.</small></label>
				<label class="ad-field"><span>Details, one per line</span><textarea name="details" value={p.details.join('\n')}></textarea></label>
				<div class="ad-grid2">
					<label class="ad-field"><span>Fit note</span><textarea name="fit_note" bind:value={p.fit_note}></textarea></label>
					<label class="ad-field"><span>Care</span><textarea name="care" bind:value={p.care}></textarea></label>
				</div>
				<h2>Arabic translation</h2>
				<p class="ad-quiet">Leave a field blank to show its English version on the Arabic storefront.</p>
				<label class="ad-field"><span>Name</span><input name="ar_title" bind:value={ar.title} dir="rtl" /></label>
				<label class="ad-field"><span>Line under the price</span><input name="ar_summary" bind:value={ar.summary} dir="rtl" /></label>
				<label class="ad-field"><span>Description</span><textarea class="ad-rich" name="ar_description" bind:value={ar.description} dir="rtl"></textarea></label>
				<label class="ad-field"><span>Details, one per line</span><textarea name="ar_details" bind:value={ar.detailsText} dir="rtl"></textarea></label>
				<div class="ad-grid2">
					<label class="ad-field"><span>Fit note</span><textarea name="ar_fit_note" bind:value={ar.fit_note} dir="rtl"></textarea></label>
					<label class="ad-field"><span>Care</span><textarea name="ar_care" bind:value={ar.care} dir="rtl"></textarea></label>
				</div>
				{#if data.filters.length}
					<h3>Arabic product attributes</h3>
					<div class="ad-grid2">
						{#each data.filters as flt}<label class="ad-field"><span>{flt.label}</span><input name="ar_attr_{flt.key}" value={[].concat(ar.attributes?.[flt.key] || []).join(', ')} dir="rtl" /></label>{/each}
					</div>
					<small class="ad-quiet">Separate multiple translated values with commas, in the same order as the English values.</small>
				{/if}
				<h3>Filters</h3>
				<div class="ad-grid2">
					{#each data.filters as flt}<label class="ad-field"><span>{flt.label}</span><input name="attr_{flt.key}" value={attr(flt.key)} placeholder="Separate several with commas" /></label>{/each}
				</div>
			</div>

			<div class="ad-box">
				<h2>Photographs</h2>
				<p class="ad-quiet">The first photograph shows on product cards. Give a photograph a colour to show it only when that colour is chosen.</p>
				<ul class="ad-thumbs">
					{#each images as im, i (im.media.id + i)}
						<li>
							<img src={src(im.media, 540)} alt={im.media.alt} />
							<select class="ad-in" bind:value={im.colour} aria-label="Colour of this photograph"><option value="">Every colour</option>{#each colourNames as c}<option value={c}>{c}</option>{/each}</select>
							<span class="ad-tools"><button class="ad-link" type="button" onclick={() => move(images, i, -1)} disabled={i === 0}>←</button><button class="ad-link" type="button" onclick={() => move(images, i, 1)} disabled={i === images.length - 1}>→</button><button class="ad-link ad-link--danger" type="button" onclick={() => images.splice(i, 1)}>Remove</button></span>
						</li>
					{/each}
				</ul>
				<div style="margin-top:12px"><ImagePicker label="Add a photograph" folder="products" onpick={(m) => images.push({ media: m, colour: '' })} /></div>
			</div>

			<div class="ad-box">
				<h2>Variants</h2>
				<p class="ad-quiet">One row for each colour and size you sell. Leave price empty to use the product price; leave cost override empty to use the product's default unit cost.</p>
				<table class="ad-table ad-vars">
					<thead><tr><th>Colour</th><th>Size</th><th>SKU</th><th>Price</th><th>Cost override</th><th>On hand</th><th></th></tr></thead>
					<tbody>
						{#each variants as v, i}
							<tr>
								<td><input class="ad-in" bind:value={v.colour} list="colours" aria-label="Colour" /><input class="ad-in" bind:value={v.ar_colour} placeholder="Arabic colour" aria-label="Arabic colour" dir="rtl" /></td>
								<td><input class="ad-in" bind:value={v.size} style="width:70px" aria-label="Size" /></td>
								<td><input class="ad-in" bind:value={v.sku} aria-label="SKU" /></td>
								<td><input class="ad-in" bind:value={v.price} inputmode="decimal" style="width:90px" aria-label="Price" /></td>
								<td><input class="ad-in" bind:value={v.cost_price} inputmode="decimal" style="width:90px" aria-label="Unit cost override" /></td>
								<td><input class="ad-in" type="number" min="0" bind:value={v.stock} style="width:80px" aria-label="On-hand stock" /><small class="ad-quiet">{v.reserved || 0} reserved</small></td>
								<td><button class="ad-link ad-link--danger" type="button" onclick={() => variants.splice(i, 1)}>Remove</button></td>
							</tr>
						{/each}
					</tbody>
				</table>
				<datalist id="colours">{#each data.colours as c}<option value={c.name}></option>{/each}</datalist>
				<div class="ad-tools" style="margin-top:12px">
					<button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={() => variants.push({ id: null, colour: colourNames[0] || '', ar_colour: '', size: '', sku: '', price: '', cost_price: '', stock: 0 })}>Add a row</button>
					<span class="ad-quiet">or make every combination of</span>
					<input class="ad-in" style="width:180px" bind:value={gen.colours} placeholder="Colours: Ivory, Black" aria-label="Colours" />
					<input class="ad-in" style="width:160px" bind:value={gen.sizes} aria-label="Sizes" />
					<button class="ad-btn ad-btn--line ad-btn--small" type="button" onclick={makeAll}>Add</button>
				</div>
			</div>
		</div>
		<div>
			<div class="ad-box ad-form">
				<label class="ad-field"><span>Status</span><select name="status" bind:value={p.status}><option value="active">For sale</option><option value="draft">Draft (hidden)</option><option value="archived">Archived (hidden)</option></select></label>
				<div class="ad-grid2">
					<label class="ad-field"><span>Price ({page.data.currency})</span><input name="price" inputmode="decimal" value={(p.price / 100).toString()} required /></label>
					<label class="ad-field"><span>Default unit cost ({page.data.currency})</span><input name="cost_price" inputmode="decimal" value={p.cost_price == null ? '' : (p.cost_price / 100).toString()} /><small>Optional. New orders save a cost snapshot; unknown costs make profit figures incomplete.</small></label>
					<label class="ad-field"><span>Was (optional)</span><input name="compare_at" inputmode="decimal" value={p.compare_at ? (p.compare_at / 100).toString() : ''} /></label>
				</div>
				<label class="ad-field"><span>Address</span><input name="slug" bind:value={p.slug} placeholder="made from the name" /><small>/products/{p.slug || '…'}</small></label>
				<label class="ad-field"><span>Order in lists</span><input name="sort" type="number" bind:value={p.sort} /><small>Lower numbers come first under “Featured”.</small></label>
			</div>
			<div class="ad-box">
				<h2>Collections</h2>
				<div style="max-height:260px;overflow:auto;display:grid;gap:4px">
					{#each data.cats as c}<label class="ad-check"><input type="checkbox" checked={categories.includes(c.id)} onchange={() => (categories = toggle(categories, c.id))} /> {c.label}</label>{/each}
				</div>
				<label class="ad-field" style="margin-top:12px"><span>Main collection (for the breadcrumb)</span>
					<select name="primary" value={p.primary_category_id || ''}><option value="">The first one ticked</option>{#each data.cats.filter((c) => categories.includes(c.id)) as c}<option value={c.id}>{c.label}</option>{/each}</select>
				</label>
			</div>
			<div class="ad-box">
				<h2>Complete the look</h2>
				<p class="ad-quiet">Shown on this product's page and in the bag.</p>
				<select class="ad-in" onchange={(e) => { if (e.currentTarget.value && !look.includes(e.currentTarget.value)) look = [...look, e.currentTarget.value]; e.currentTarget.value = ''; }}><option value="">Add a product…</option>{#each data.all as x}<option value={x.id}>{x.title}</option>{/each}</select>
				<ul style="margin:8px 0 0;padding-inline-start:18px">{#each look as id}<li>{data.all.find((x) => x.id === id)?.title} <button class="ad-link ad-link--danger" type="button" onclick={() => (look = look.filter((x) => x !== id))}>Remove</button></li>{/each}</ul>
				<h2 style="margin-top:18px">You may also like</h2>
				<p class="ad-quiet">Empty: other pieces from the main collection.</p>
				<select class="ad-in" onchange={(e) => { if (e.currentTarget.value && !related.includes(e.currentTarget.value)) related = [...related, e.currentTarget.value]; e.currentTarget.value = ''; }}><option value="">Add a product…</option>{#each data.all as x}<option value={x.id}>{x.title}</option>{/each}</select>
				<ul style="margin:8px 0 0;padding-inline-start:18px">{#each related as id}<li>{data.all.find((x) => x.id === id)?.title} <button class="ad-link ad-link--danger" type="button" onclick={() => (related = related.filter((x) => x !== id))}>Remove</button></li>{/each}</ul>
			</div>
			<div class="ad-box ad-form">
				<label class="ad-field"><span>Title for search engines</span><input name="seo_title" bind:value={p.seo_title} /></label>
				<label class="ad-field"><span>Description for search engines</span><textarea name="seo_description" bind:value={p.seo_description}></textarea></label>
				<label class="ad-field"><span>Arabic title for search engines</span><input name="ar_seo_title" bind:value={ar.seo_title} dir="rtl" /></label>
				<label class="ad-field"><span>Arabic description for search engines</span><textarea name="ar_seo_description" bind:value={ar.seo_description} dir="rtl"></textarea></label>
			</div>
		</div>
	</div>
</form>
{#if p.id}
	<div class="ad-tools">
		<form method="POST" action="?/duplicate"><button class="ad-link" type="submit">Duplicate</button></form>
		<form method="POST" action="?/delete" use:enhance onsubmit={(e) => { if (!confirm('Delete this product? Products in past orders are archived instead.')) e.preventDefault(); }}><button class="ad-link ad-link--danger" type="submit">Delete</button></form>
	</div>
{/if}
