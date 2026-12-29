<script>
	import { page } from '$app/state';
	import { INTERNATIONAL_REGION, REGION_GROUPS, regionChoice, regionLanguages } from '$lib/regions.js';

	const names = {
		en: new Intl.DisplayNames(['en'], { type: 'region' }),
		ar: new Intl.DisplayNames(['ar'], { type: 'region' }),
		id: new Intl.DisplayNames(['id'], { type: 'region' })
	};
	const language = $derived(page.data.language || 'en');
	const arabic = $derived(language === 'ar');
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
	<title>{arabic ? 'اختر بلدك أو منطقتك' : 'Select Your Country/Region'} | {page.data.site.wordmark}</title>
	<meta name="robots" content="noindex,follow" />
</svelte:head>

<div class="regions">
	{#if message}<p class="regions__error" role="alert">{message}</p>{/if}

	<header class="regions__intro">
		<p>{arabic ? 'البلد / المنطقة' : 'Country / Region'}</p>
		<h1>{arabic ? 'اختر بلدك أو منطقتك' : 'Choose your country or region'}</h1>
	</header>

	<div class="regions__grid">
		{#each REGION_GROUPS as group}
			<section class="regions__group">
				<h2>{arabic ? group.ar : group.en}</h2>
				<ul>
					{#each group.countries as code}
						{#each regionLanguages(code) as optionLanguage}
							<li>
								<button type="button" disabled={busy} aria-pressed={page.data.region === code && language === optionLanguage} onclick={() => selectRegion(code, optionLanguage)}>
									<span class="regions__label" lang={optionLanguage} translate="no">
										{names[optionLanguage]?.of(code) || names.en.of(code)}
										{optionLanguage === 'ar' ? ' (العربية)' : optionLanguage === 'id' ? ' (Bahasa)' : ''}
									</span>
								</button>
							</li>
						{/each}
					{/each}
				</ul>
			</section>
		{/each}
	</div>

	<div class="regions__other">
		<span>{arabic ? 'بلدان أو مناطق أخرى:' : 'Other Countries / Regions:'}</span>
		<button type="button" lang="en" translate="no" disabled={busy} aria-pressed={page.data.region === INTERNATIONAL_REGION} onclick={() => selectRegion(INTERNATIONAL_REGION, 'en')}>International</button>
	</div>
</div>

<style>
	.regions{min-height:calc(100svh - var(--header));background:var(--ivory);color:var(--ink)}
	.regions__intro{padding:clamp(34px,5vw,64px) clamp(22px,3vw,48px) 8px}
	.regions__intro p{margin:0 0 10px;color:var(--taupe-text);font-family:var(--sans);font-size:11px;letter-spacing:.1em;text-transform:uppercase}
	.regions__intro h1{margin:0;font-family:var(--display);font-size:clamp(32px,4vw,52px);font-weight:300;line-height:1.08}
	.regions__grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));min-height:560px;padding:36px 0 0}
	.regions__group{min-width:0;padding:0 clamp(22px,2.8vw,42px)}
	.regions__group + .regions__group{border-inline-start:1px solid var(--line)}
	.regions__group h2{margin-block-end:20px;font-family:var(--sans);font-size:18px;font-weight:400;line-height:1.25}
	.regions__group ul{display:grid;gap:5px;margin:0;padding:0;list-style:none}
	.regions__group button{display:flex;align-items:center;width:100%;min-height:40px;text-align:start;font-family:var(--sans);font-size:14px;line-height:1.35;cursor:pointer}
	.regions__group button:disabled{opacity:.55}
	.regions__group button[aria-pressed=true]{font-weight:600}
	.regions__label{position:relative;width:max-content;max-width:100%;padding-block:3px;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size .7s cubic-bezier(.22,.61,.36,1)}
	.regions__group button[aria-pressed=true] .regions__label{background-size:100% 1px}
	@media(hover:hover){.regions__group button:hover .regions__label{background-size:100% 1px}}
	.regions__other{display:flex;align-items:center;gap:8px;min-height:54px;padding-inline:clamp(22px,3vw,48px);border-block-start:1px solid var(--line);border-block-end:1px solid var(--line);font-family:var(--sans);font-size:15px}
	.regions__other button{color:var(--ink);text-decoration:none;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size .7s cubic-bezier(.22,.61,.36,1);cursor:pointer}
	.regions__other button[aria-pressed=true]{font-weight:600;background-size:100% 1px}
	@media(hover:hover){.regions__other button:hover{background-size:100% 1px}}
	.regions__error{padding:12px clamp(22px,3vw,48px);color:var(--error)}
	@media(max-width:1199px){.regions__grid{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:44px}.regions__group:nth-child(4){border-inline-start:0}.regions__group:nth-child(4),.regions__group:nth-child(5){min-height:150px}}
	@media(max-width:899px){.regions__grid{grid-template-columns:repeat(2,minmax(0,1fr));padding-block-start:34px}.regions__group:nth-child(odd){border-inline-start:0}.regions__group:nth-child(even){border-inline-start:1px solid var(--line)}.regions__group:nth-child(3),.regions__group:nth-child(5){border-inline-start:0}}
	@media(max-width:560px){.regions__grid{grid-template-columns:1fr;row-gap:34px}.regions__group,.regions__group:nth-child(odd),.regions__group:nth-child(even){border-inline-start:0;padding-inline:22px}.regions__group h2{margin-block-end:10px}.regions__group button{min-height:44px;font-size:15px}.regions__other{align-items:flex-start;flex-direction:column;gap:2px;padding-block:14px}}
</style>
