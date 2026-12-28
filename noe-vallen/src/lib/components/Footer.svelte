<script>
	import { page } from '$app/state';
	import { INTERNATIONAL_REGION, regionLanguages } from '$lib/regions.js';

	let { site } = $props();
	const cols = $derived(['care', 'brand', 'legal'].map((k) => site.menus[k]).filter((m) => m?.items?.length));
	const mark = $derived(Math.min(36, Math.round((262 / Math.max(1, site.wordmark.length)) * 100) / 100));
	const region = $derived(page.data.region === INTERNATIONAL_REGION
		? (page.data.language === 'ar' ? 'دولي' : 'International')
		: page.data.region ? new Intl.DisplayNames([page.data.language || 'en'], { type: 'region' }).of(page.data.region) : '');
	const canSwitchLanguage = $derived(!!page.data.region && regionLanguages(page.data.region).includes('ar'));
	let switching = $state(false);
	let switchError = $state('');

	async function switchLanguage() {
		if (switching || !canSwitchLanguage) return;
		switching = true;
		switchError = '';
		try {
			const response = await fetch('/api/region', {
				method: 'POST',
				body: new URLSearchParams({ region: page.data.region, language: page.data.language === 'ar' ? 'en' : 'ar' })
			});
			if (!response.ok) {
				const result = await response.json();
				switchError = page.data.language === 'ar' ? 'تعذر تغيير اللغة. يرجى المحاولة مرة أخرى.' : result.message;
				return;
			}
			location.reload();
		} catch (cause) {
			console.error('Unable to change language:', cause);
			switchError = page.data.language === 'ar' ? 'تعذر تغيير اللغة. يرجى المحاولة مرة أخرى.' : 'Unable to change language. Please try again.';
		} finally {
			switching = false;
		}
	}
</script>

<footer class="footer">
	<div class="footer__cols">
		{#each cols as m}
			<nav aria-label={m.name}>
				<h2>{m.name}</h2>
				<ul>{#each m.items as n}<li><a href={n.url}>{n.title}</a></li>{/each}</ul>
			</nav>
		{/each}
		{#if site.social.length}
			<nav aria-label="Social">
				<h2>Social</h2>
				<ul>{#each site.social as [label, url]}<li><a href={url} rel="noopener">{label}</a></li>{/each}</ul>
			</nav>
		{/if}
	</div>
	<div class="footer__region">
		<span>{page.data.language === 'ar' ? 'البلد / المنطقة' : 'Country / Region'}</span>
		<a href="/country-region">{region || (page.data.language === 'ar' ? 'اختاري بلدك أو منطقتك' : 'Choose your location')} <span aria-hidden="true">↗</span></a>
		{#if canSwitchLanguage}
			<button type="button" class="footer__language" lang={page.data.language === 'ar' ? 'en' : 'ar'} translate="no" disabled={switching} onclick={switchLanguage}>{page.data.language === 'ar' ? 'Switch to English' : 'التبديل إلى اللغة العربية'}</button>
		{/if}
		{#if switchError}<p class="footer__language-error" role="alert">{switchError}</p>{/if}
	</div>
	<p class="footer__mark notranslate" translate="no" aria-hidden="true" style="--mark:{mark}vw">{site.wordmark}</p>
	<div class="footer__base"><p class="notranslate" translate="no">&copy; {new Date().getFullYear()} {site.wordmark}</p></div>
	{#if site.demo}<p class="demo-strip">{site.demo}</p>{/if}
</footer>
