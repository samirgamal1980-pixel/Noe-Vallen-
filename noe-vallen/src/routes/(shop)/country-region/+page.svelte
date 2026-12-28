<script>
	import { page } from '$app/state';
	import { countryCurrency, currencySymbol } from '$lib/currency.js';
	import { INTERNATIONAL_REGION, REGION_GROUPS, regionChoice, regionLanguages } from '$lib/regions.js';

	const names = {
		en: new Intl.DisplayNames(['en'], { type: 'region' }),
		ar: new Intl.DisplayNames(['ar'], { type: 'region' })
	};
	const language = $derived(page.data.language || 'en');
	const arabic = $derived(language === 'ar');
	const current = $derived(countryCurrency(page.data.region));

	let busy = $state(false);
	let message = $state('');

	async function selectRegion(code, selectedLanguage) {
		if (!regionChoice(code, selectedLanguage) || busy) return;
		busy = true;
		message = '';
		try {
			const response = await fetch('/api/region', {
				method: 'POST',
				body: new URLSearchParams({ region: code, language: selectedLanguage })
			});
			if (!response.ok) {
				const result = await response.json();
				message = arabic
					? 'تعذر تغيير البلد أو المنطقة أو تحويل العملة. يرجى اختيار منطقة أخرى أو المحاولة لاحقاً.'
					: result.message;
				return;
			}
			location.assign('/');
		} catch (cause) {
			console.error('Unable to update country or region:', cause);
			message = arabic ? 'تعذر تغيير البلد أو المنطقة. يرجى المحاولة مرة أخرى.' : 'Unable to change country or region. Please try again.';
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>{arabic ? 'البلد والمنطقة' : 'Country & Region'} | {page.data.site.wordmark}</title>
	<meta name="robots" content="noindex,follow" />
</svelte:head>

<div class="regions wrap">
	<header class="regions__head">
		<div>
			<p class="regions__eyebrow">{arabic ? 'تجربتك مع' : 'Your experience with'} <span translate="no">{page.data.site.wordmark}</span></p>
			<h1>{arabic ? 'اختاري بلدك أو منطقتك' : 'Choose your country or region'}</h1>
			<p class="regions__intro">{arabic ? 'اختاري بلدك واللغة المتاحة لعرض الأسعار بالعملة المناسبة.' : 'Choose your location and available language to see prices in the appropriate currency.'}</p>
		</div>
		<p class="regions__current">
			<span>{arabic ? 'اختيارك الحالي' : 'Currently viewing'}</span>
			<strong>{current ? names[language].of(current.countryCode) : (arabic ? 'دولي' : 'International')}</strong>
			<small>{currencySymbol(page.data.site.currency, language)}{currencySymbol(page.data.site.currency, language) === page.data.site.currency ? '' : ` ${page.data.site.currency}`}</small>
		</p>
	</header>

	{#if message}<p class="regions__error" role="alert">{message}</p>{/if}

	<div class="regions__grid">
		{#each REGION_GROUPS as group}
			<section class="regions__group">
				<h2>{arabic ? group.ar : group.en}</h2>
				<ul>
					{#each group.countries as code}
						{#each regionLanguages(code) as optionLanguage}
							<li>
								<button type="button" disabled={busy} aria-pressed={page.data.region === code && language === optionLanguage} onclick={() => selectRegion(code, optionLanguage)}>
									<span lang={optionLanguage} translate="no">{names[optionLanguage].of(code)} ({optionLanguage === 'ar' ? 'العربية' : 'English'})</span>
									<span class="regions__arrow" aria-hidden="true">↗</span>
								</button>
							</li>
						{/each}
					{/each}
				</ul>
			</section>
		{/each}
	</div>

	<div class="regions__other">
		<div>
			<h2>{arabic ? 'بلد أو منطقة أخرى' : 'Other countries & regions'}</h2>
			<p>{arabic ? 'للبلدان الأخرى، تصفحي باللغة الإنجليزية وبالدولار الأمريكي.' : 'For all other locations, browse in English with prices in US dollars.'}</p>
		</div>
		<button type="button" class="btn" lang="en" translate="no" disabled={busy} aria-pressed={page.data.region === INTERNATIONAL_REGION} onclick={() => selectRegion(INTERNATIONAL_REGION, 'en')}>International (English · USD)</button>
	</div>
</div>

<style>
	.regions{padding-block:clamp(56px,8vw,112px) clamp(72px,9vw,140px)}
	.regions__head{display:flex;justify-content:space-between;align-items:end;gap:32px;padding-block-end:38px;border-bottom:1px solid var(--line)}
	.regions__eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--taupe-text)}
	.regions h1{max-width:680px;margin-block:16px;font-family:var(--display);font-size:clamp(44px,6vw,78px);font-weight:200;line-height:.98}
	.regions__intro,.regions__other p{color:var(--taupe-text);font-size:15px}
	.regions__current{display:grid;gap:3px;min-width:160px;padding-inline-start:20px;border-inline-start:1px solid var(--line)}
	.regions__current span{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--taupe-text)}
	.regions__current strong{font-weight:500}
	.regions__current small{font-size:13px;color:var(--taupe-text)}
	.regions__grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(24px,3vw,48px);padding-block:48px 56px}
	.regions__group h2,.regions__other h2{margin-block-end:18px;font-family:var(--display);font-size:30px;font-weight:300;line-height:1.1}
	.regions__group button{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:43px;padding:7px 0;border-bottom:1px solid var(--line);text-align:start;font-size:15px}
	.regions__group button:disabled{opacity:.55}
	.regions__group button[aria-pressed=true]{font-weight:600}
	.regions__arrow{color:var(--taupe-text);transition:transform .2s}
	.regions__group button:hover .regions__arrow{transform:translate(3px,-3px)}
	.regions__other{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:28px;background:var(--beige)}
	.regions__other h2{margin-block-end:6px}
	.regions__other .btn{min-height:48px}
	.regions__error{margin-block-start:24px;color:var(--error)}
	@media(max-width:899px){.regions__grid{grid-template-columns:repeat(2,minmax(0,1fr))}.regions__other{align-items:stretch;flex-direction:column}}
	@media(max-width:560px){.regions__head{align-items:start;flex-direction:column}.regions__grid{grid-template-columns:1fr;gap:36px}.regions__other{padding:22px}}
</style>
