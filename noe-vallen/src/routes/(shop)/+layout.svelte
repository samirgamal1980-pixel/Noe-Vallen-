<script>
	import '$lib/styles.css';
	import '$lib/app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import BagDrawer from '$lib/components/BagDrawer.svelte';
	import SearchDialog from '$lib/components/SearchDialog.svelte';
	import CookieBanner from '$lib/components/CookieBanner.svelte';
	import VisitorAnalytics from '$lib/components/VisitorAnalytics.svelte';
	import LanguageTranslate from '$lib/components/LanguageTranslate.svelte';
	import StorefrontSlot from '$lib/components/StorefrontSlot.svelte';
	import { ui, wishLoad, consentLoad } from '$lib/state.svelte.js';

	let { data, children } = $props();
	const vars = $derived(
		':root{' +
			Object.entries(data.site.colours)
				.filter(([, v]) => /^#[0-9a-f]{3,8}$/i.test(v))
				.map(([k, v]) => `--${k.replace('_', '-')}:${v}`)
				.join(';') +
			'}'
	);
	const overlay = $derived(page.data.overlay);

	onMount(() => {
		wishLoad(!!data.user);
		consentLoad();
	});
</script>

<svelte:head>
	{@html `<style>${vars}</style>`}
	{#if !page.data.seo?.title}<title>{data.site.wordmark}</title>{/if}
	<meta name="description" content={page.data.seo?.description || data.site.seo_description} />
	<meta property="og:site_name" content={data.site.wordmark} />
	{#if page.data.seo?.noindex}<meta name="robots" content="noindex,follow" />{/if}
</svelte:head>

<div class={['app', !!overlay && 'has-overlay']} data-tone={overlay || 'dark'}>
	<a class="skip" href="#main">Skip to content</a>
	<Header site={data.site} user={data.user} count={data.bag.count} />
	{#if data.currencyWarning}
		<p class="notice notice--err" role="alert">{data.language === 'ar' ? 'تعذر تحويل العملة المختارة. تم عرض أسعار المتجر الأصلية؛ يرجى اختيار بلد أو منطقة أخرى.' : 'The selected currency is unavailable. Prices are shown in the store currency; please choose another country or region.'}</p>
	{/if}
	<main id="main" tabindex="-1">
		<StorefrontSlot slot="top" />
		{@render children()}
		<StorefrontSlot slot="bottom" />
	</main>
	<Footer site={data.site} />
</div>

<BagDrawer bag={data.bag} site={data.site} />
<SearchDialog site={data.site} />
<VisitorAnalytics />
<LanguageTranslate />
<CookieBanner text={data.site.cookie} language={data.language} />
<div class={['toast', ui.toastOn && 'is-on']} role="status" aria-live="polite">{ui.toast}</div>
