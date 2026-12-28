<script>
	import { enhance } from '$app/forms';
	import { page as here } from '$app/state';
	import SectionEditor from '$lib/admin/SectionEditor.svelte';
	import { withDefaults, itemDefaults } from '$lib/sections/schema.js';
	import { applySectionTranslations } from '$lib/localization.js';
	let { data, form } = $props();
	const start = () => structuredClone(data.page);
	let p = $state(start());
	const uid = () => Math.random().toString(36).slice(2, 10);
	const normalizedSections = (p.sections || []).map((s) => ({ id: s.id || uid(), type: s.type, settings: withDefaults(s.type, s.settings), items: (s.items || []).map((i) => itemDefaults(s.type, i)) }));
	let sections = $state(normalizedSections);
	let ar = $state({ ...(p.translations?.ar || {}) });
	let arSections = $state(applySectionTranslations(JSON.parse(JSON.stringify(normalizedSections)), ar.sections));
	let saved = $state(here.url.searchParams.has('saved'));
	const url = $derived(p.slug === 'home' ? '/' : `/${p.slug}`);
</script>

<form method="POST" action="?/save" use:enhance={() => async ({ result, update }) => { await update({ reset: false }); saved = result.type === 'success'; }}>
	<div class="ad-bar">
		<h1>{data.page.id ? p.title || 'Page' : 'New page'}</h1>
		<div class="ad-tools">
			{#if data.page.id}<a class="ad-btn ad-btn--line" href={url} target="_blank">View</a>{/if}
			<button class="ad-btn" type="submit">Save</button>
		</div>
	</div>
	{#if form?.message}<p class="ad-box ad-err">{form.message}</p>{:else if saved}<p class="ad-ok" role="status">Saved.</p>{/if}
	<div class="ad-cols ad-cols--wide">
		<div>
			{#if p.template === 'sections' || sections.length}
				<div class="ad-box">
					<h2>Sections</h2>
					<p class="ad-quiet">The page is built from these sections, top to bottom. Open one to change its text, photographs and links.</p>
					<SectionEditor bind:sections cats={data.cats} />
				</div>
			{/if}
			{#if p.template === 'sections' || sections.length}
				<div class="ad-box">
					<h2>Arabic section translations</h2>
					<p class="ad-quiet">Translate the text fields below. Section order, images and links stay controlled by the English editor; blank fields fall back to English.</p>
					<SectionEditor bind:sections={arSections} cats={data.cats} translationsOnly={true} />
				</div>
			{/if}
			<div class="ad-box ad-form">
				<label class="ad-field"><span>{p.template === 'sections' ? 'Text under the sections (optional)' : 'Text'}</span><textarea class="ad-rich" name="body" style="min-height:260px" bind:value={p.body}></textarea><small>HTML: &lt;h2&gt;, &lt;p&gt;, &lt;a href="…"&gt;, lists. Replace every part in [square brackets] with your own terms.</small></label>
				<label class="ad-field"><span>Arabic text</span><textarea class="ad-rich" name="ar_body" style="min-height:260px" bind:value={ar.body} dir="rtl"></textarea></label>
			</div>
		</div>
		<div>
			<div class="ad-box ad-form">
				<label class="ad-field"><span>Title</span><input name="title" bind:value={p.title} required /></label>
				<label class="ad-field"><span>Arabic title</span><input name="ar_title" bind:value={ar.title} dir="rtl" /></label>
				<label class="ad-field"><span>Address</span><input name="slug" bind:value={p.slug} disabled={p.slug === 'home'} placeholder="our-story" /><small>yourdomain.com{url}</small></label>
				{#if p.slug === 'home'}<input type="hidden" name="slug" value="home" />{/if}
				<label class="ad-field"><span>Template</span>
					<select name="template" bind:value={p.template}><option value="sections">Sections, full width</option><option value="care">Customer care, with side menu</option><option value="legal">Legal, with side menu</option><option value="plain">Plain text page</option></select>
				</label>
				<label class="ad-field"><span>Status</span><select name="status" bind:value={p.status}><option value="published">Published</option><option value="draft">Draft (only the team sees it)</option></select></label>
				<label class="ad-field"><span>Title for search engines</span><input name="seo_title" bind:value={p.seo_title} /></label>
				<label class="ad-field"><span>Description for search engines</span><textarea name="seo_description" bind:value={p.seo_description}></textarea></label>
				<label class="ad-field"><span>Arabic title for search engines</span><input name="ar_seo_title" bind:value={ar.seo_title} dir="rtl" /></label>
				<label class="ad-field"><span>Arabic description for search engines</span><textarea name="ar_seo_description" bind:value={ar.seo_description} dir="rtl"></textarea></label>
			</div>
		</div>
	</div>
	<input type="hidden" name="sections" value={JSON.stringify(sections)} />
	<input type="hidden" name="ar_sections" value={JSON.stringify(arSections)} />
</form>
{#if data.page.id && p.slug !== 'home'}
	<form method="POST" action="?/delete" onsubmit={(e) => { if (!confirm('Delete this page? This cannot be undone.')) e.preventDefault(); }}><button class="ad-link ad-link--danger" type="submit">Delete this page</button></form>
{/if}
