<script>
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import Icon from '$lib/components/Icon.svelte';
	import Media from '$lib/components/Media.svelte';
	import MeasureGuide from '$lib/components/MeasureGuide.svelte';
	import { COUNTRIES } from '$lib/countries.js';
	import sketches from '$lib/bespoke/sketches.js';
	import { slugify, isEmail } from '$lib/util.js';

	let { s, title = 'Begin your bespoke request' } = $props();
	const v = $derived(s.settings);
	const lines = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
	const swatches = (t) => lines(t).map((r) => { const m = r.match(/^(.*?):\s*(#[0-9a-f]{3,8})$/i); return m ? [m[1].trim(), m[2]] : [r, '']; });
	const STYLES = ['Evening Gown', 'Maxi Dress', 'Midi Dress', 'Mini Dress', 'Cocktail Dress', 'Formal Dress', 'Minimalist Dress', 'Romantic Dress', 'Structured Dress', 'Custom Design / Other'];
	const styles = $derived(s.items.filter((i) => i.title).length ? s.items.filter((i) => i.title) : STYLES.map((t) => ({ title: t, image: null })));
	const max = $derived(Math.max(0, Math.min(10, Number(v.max_images) || 0)));
	const STEPS = ['Occasion', 'Style', 'Silhouette', 'Fabric and colour', 'Measurements', 'Budget and timing', 'Your details', 'Review'];
	const MEASURES = [['m_bust', 'Bust'], ['m_waist', 'Waist'], ['m_hips', 'Hips'], ['m_shoulders', 'Shoulder width'], ['m_length', 'Dress length'], ['m_height', 'Height']];
	const HAVE = 'I have my measurements';
	const KEY = 'nv:bespoke';
	const footerCountry = $derived(COUNTRIES.some(([code]) => code === page.data.region) ? page.data.region : '');

	const blank = () => ({
		occasion: '', occasion_note: '', style: [], style_note: '', length: '', neckline: [], sleeves: [], fit: [], details: [], shape_note: '',
		fabric: [], color: [], fabric_note: '', image_links: '', measure_choice: '', m_bust: '', m_waist: '', m_hips: '', m_shoulders: '', m_length: '', m_height: '',
		budget: '', event_date: '', delivery_date: '', timing_note: '', name: '', email: '', country: '', phone: '', contact_by: 'Email', notes: '', consent: false, website: ''
	});
	let d = $state(blank());
	let at = $state(1);
	let reached = $state(1);
	let unit = $state('cm');
	let files = $state([]);
	let fileErr = $state('');
	let err = $state('');
	let bad = $state({});
	let sending = $state(false);
	let over = $state(false);
	let root = $state();
	let ready = $state(false);

	onMount(() => {
		try {
			const saved = JSON.parse(sessionStorage.getItem(KEY));
			if (saved) {
				d = { ...blank(), ...saved.d };
				if (saved.region !== page.data.region && footerCountry) d.country = footerCountry;
				at = saved.at || 1;
				reached = saved.reached || 1;
				unit = saved.unit || 'cm';
			} else d.country = footerCountry;
		} catch {}
		ready = true;
	});
	$effect(() => {
		const snapshot = JSON.stringify({ d: { ...d, website: '' }, at, reached, unit, region: page.data.region });
		if (ready) try { sessionStorage.setItem(KEY, snapshot); } catch {}
	});

	const ERR = {
		occasion: 'Choose the occasion that fits best. “Other” is fine.',
		style: 'Choose at least one style to start from.',
		name: 'Enter your full name.',
		email: 'Enter an email address, for example name@example.com.',
		country: 'Choose your country.',
		phone: 'Enter a phone number, or choose email as your contact method.',
		consent: 'Tick the box so we may use these details to answer your request.',
		measure: 'Enter measurements as numbers, for example 92 or 36.5.'
	};
	const num = (x) => parseFloat(String(x).replace(',', '.'));

	/** First problem on a step: [field, message] or null. */
	function problem(n) {
		if (n === 1 && !d.occasion) return ['occasion', ERR.occasion];
		if (n === 2 && !d.style.length) return ['style', ERR.style];
		if (n === 5 && d.measure_choice === HAVE) for (const [k] of MEASURES) if (String(d[k]).trim() && !(num(d[k]) > 0)) return [k, ERR.measure];
		if (n === 7) {
			if (!d.name.trim()) return ['name', ERR.name];
			if (!isEmail(d.email)) return ['email', ERR.email];
			if (!d.country) return ['country', ERR.country];
			if (d.contact_by === 'Phone' && !d.phone.trim()) return ['phone', ERR.phone];
			if (!d.consent) return ['consent', ERR.consent];
		}
		return null;
	}
	async function valid(n) {
		const p = problem(n);
		bad = p ? { [p[0]]: true } : {};
		err = p ? p[1] : '';
		if (p) {
			await tick();
			root.querySelector(`[name="${p[0]}"]`)?.focus();
		}
		return !p;
	}
	async function show(n, move = true) {
		at = Math.min(8, Math.max(1, n));
		reached = Math.max(reached, at);
		err = '';
		bad = {};
		if (move) {
			await tick();
			const y = root.getBoundingClientRect().top + scrollY - 60;
			if (scrollY > y) scrollTo({ top: y, behavior: 'instant' });
			root.querySelector(`#bf-h${at}`)?.focus({ preventScroll: true });
		}
	}
	async function next() {
		if (await valid(at)) show(at + 1);
	}
	async function go(n) {
		if (n <= reached && (n < at || (await valid(at)))) show(n);
	}
	function setUnit(u) {
		if (u === unit) return;
		const k = u === 'in' ? 1 / 2.54 : 2.54;
		for (const [m] of MEASURES) {
			const x = num(d[m]);
			if (x > 0) d[m] = String(Math.round(x * k * 4) / 4);
		}
		unit = u;
	}

	async function shrink(file) {
		try {
			const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
			const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
			const c = document.createElement('canvas');
			c.width = Math.round(bmp.width * k);
			c.height = Math.round(bmp.height * k);
			c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
			const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
			return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
		} catch {
			return file;
		}
	}
	async function addFiles(list) {
		fileErr = '';
		for (const f of list) {
			if (!f.type.startsWith('image/') || files.length >= max) {
				fileErr = `Add up to ${max} image files, each under 10 MB.`;
				continue;
			}
			const g = await shrink(f);
			if (g.size > 10e6) {
				fileErr = `Add up to ${max} image files, each under 10 MB.`;
				continue;
			}
			files = [...files, Object.assign(g, { url: URL.createObjectURL(g) })];
		}
	}

	const out = (k) => {
		const x = d[k];
		if (Array.isArray(x)) return x.length ? x.join(', ') : '';
		return String(x || '').trim();
	};
	const REVIEW = [
		[['occasion', 'What is the occasion for your dress?'], ['occasion_note', 'Tell us more about the occasion']],
		[['style', 'Style'], ['style_note', 'Describe the dress in your own words']],
		[['length', 'Dress length'], ['neckline', 'Neckline'], ['sleeves', 'Sleeves'], ['fit', 'Fit'], ['details', 'Additional details'], ['shape_note', 'Anything else about the design']],
		[['fabric', 'Fabric'], ['color', 'Colour'], ['fabric_note', 'Fabric, texture and colour preferences'], ['image_links', 'Links to reference images']],
		[['measure_choice', 'Measurements'], ...MEASURES.map(([k, l]) => [k, l])],
		[['budget', 'Budget'], ['event_date', 'Event date'], ['delivery_date', 'Preferred delivery date'], ['timing_note', 'Additional comments']],
		[['name', 'Full name'], ['email', 'Email address'], ['country', 'Country'], ['phone', 'Phone number'], ['contact_by', 'How do you prefer to be contacted?'], ['notes', 'Additional notes']]
	];
	function rows(i) {
		const r = [];
		for (const [k, label] of REVIEW[i]) {
			if (k.startsWith('m_') && d.measure_choice !== HAVE) continue;
			let val = out(k);
			if (k === 'country') val = COUNTRIES.find((c) => c[0] === d.country)?.[1] || '';
			if (val) r.push([label, val + (k.startsWith('m_') ? ' ' + unit : '')]);
		}
		if (i === 3 && files.length) r.push(['Reference images', String(files.length)]);
		return r;
	}

	const review = $derived(at === 8 ? STEPS.slice(0, 7).map((name, i) => ({ name, i, r: rows(i) })) : []);

	async function send(e) {
		e.preventDefault();
		for (let n = 1; n <= 7; n++) {
			if (problem(n)) {
				await show(n);
				await valid(n);
				return;
			}
		}
		sending = true;
		err = '';
		try {
			const data = { ...d, consent: d.consent ? 'yes' : '', locale: document.documentElement.lang };
			if (d.measure_choice !== HAVE) for (const [k] of MEASURES) delete data[k];
			else data.unit = unit;
			const body = new FormData();
			body.append('data', JSON.stringify(data));
			for (const f of files) body.append('images', f, f.name);
			const r = await fetch('/api/bespoke', { method: 'POST', body });
			const j = await r.json().catch(() => ({}));
			if (!r.ok) throw new Error(j.message || '');
			try {
				sessionStorage.removeItem(KEY);
				sessionStorage.setItem('nv:bespoke-ref', j.ref);
			} catch {}
			await goto(v.received || '/bespoke-received');
		} catch (x) {
			err = x.message && x.message !== 'Failed to fetch' ? x.message : 'Your request did not go through. Your answers are still here. Check your connection and send it again.';
			sending = false;
		}
	}
	function keydown(e) {
		if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio' && at < 8) {
			e.preventDefault();
			next();
		}
	}
</script>

{#snippet choices(name, list, type = 'checkbox', swatch = false)}
	<div class="choices">
		{#each swatch ? swatches(list) : lines(list).map((x) => [x, '']) as [label, col]}
			<label class="choice">
				{#if type === 'radio'}
					<input type="radio" {name} value={label} checked={d[name] === label} onchange={() => (d[name] = label)} />
				{:else}
					<input type="checkbox" {name} value={label} checked={d[name].includes(label)} onchange={(e) => (d[name] = e.currentTarget.checked ? [...d[name], label] : d[name].filter((x) => x !== label))} />
				{/if}
				<span>{#if col}<i class="sw" style="--c:{col}"></i>{/if}{label}</span>
			</label>
		{/each}
	</div>
{/snippet}
{#snippet field(id, label, optional = true, span = false, input)}
	<div class={['field', span && 'span2']}><label for="bf-{id}">{label}{#if optional}{' '}<span class="opt">(optional)</span>{/if}</label>{@render input()}</div>
{/snippet}
{#snippet head(n, q, help = '')}
	<div style="display:grid;gap:12px"><h2 class="d1" id="bf-h{n}" tabindex="-1">{q}</h2>{#if help}<p class="lede">{help}</p>{/if}</div>
{/snippet}
{#snippet nav(first = false)}
	<p class="err" role="alert" hidden={!err}>{err}</p>
	<div class="bf__nav">
		{#if first}<span></span>{:else}<button class="link cta" type="button" onclick={() => show(at - 1)}>Back</button>{/if}
		<button class="btn" type="button" onclick={next}>Continue</button>
	</div>
{/snippet}

<div class="wrap">
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<form id="bespoke-form" novalidate onsubmit={send} onkeydown={keydown}>
		<div class="bf" bind:this={root}>
			<h1 class="vh">{title}</h1>
			<noscript><p class="note">This form needs JavaScript. You can also write to us through the contact page.</p></noscript>
			<div class="bf__prog">
				<p class="small" aria-live="polite">Step {at} of 8: {STEPS[at - 1]}</p>
				<div class="bf__bar">
					{#each STEPS as st, i}
						<button type="button" aria-label={st} disabled={i + 1 > reached} class={{ 'is-done': i + 1 < at }} aria-current={i + 1 === at ? 'step' : undefined} onclick={() => go(i + 1)}><i></i></button>
					{/each}
				</div>
			</div>

			<section class="bf__step" hidden={at !== 1} aria-labelledby="bf-h1">
				{@render head(1, 'What is the occasion for your dress?')}
				<fieldset class="bf__group"><legend class="vh">What is the occasion for your dress?</legend>{@render choices('occasion', v.occasions, 'radio')}</fieldset>
				{#snippet t1()}<textarea id="bf-occasion_note" name="occasion_note" bind:value={d.occasion_note}></textarea>{/snippet}
				{@render field('occasion_note', 'Tell us more about the occasion', true, false, t1)}
				{@render nav(true)}
			</section>

			<section class="bf__step" hidden={at !== 2} aria-labelledby="bf-h2">
				{@render head(2, 'What style do you envision?', 'Choose one, or several to combine.')}
				<fieldset class="bf__group">
					<legend class="vh">Style</legend>
					<div class="choices choices--pics">
						{#each styles as st}
							<label class="choice">
								<input type="checkbox" name="style" value={st.title} bind:group={d.style} />
								<span>
									{#if st.image}<Media media={st.image} ratio="r34" sizes="(min-width: 700px) 200px, 45vw" alt="" max={960} />{:else}<svg viewBox="0 0 120 160" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html sketches[slugify(st.title)] || sketches['']}</svg>{/if}
									<b>{st.title}</b>
								</span>
							</label>
						{/each}
					</div>
				</fieldset>
				{#snippet t2()}<textarea id="bf-style_note" name="style_note" bind:value={d.style_note}></textarea>{/snippet}
				{@render field('style_note', 'Describe the dress in your own words', true, false, t2)}
				{@render nav()}
			</section>

			<section class="bf__step" hidden={at !== 3} aria-labelledby="bf-h3">
				{@render head(3, 'Silhouette and design details', 'Choose what you already know. Leave the rest to our conversation.')}
				<fieldset class="bf__group"><legend>Dress length</legend>{@render choices('length', v.lengths, 'radio')}</fieldset>
				<fieldset class="bf__group"><legend>Neckline</legend>{@render choices('neckline', v.necklines)}</fieldset>
				<fieldset class="bf__group"><legend>Sleeves</legend>{@render choices('sleeves', v.sleeves)}</fieldset>
				<fieldset class="bf__group"><legend>Fit</legend>{@render choices('fit', v.fits)}</fieldset>
				<fieldset class="bf__group"><legend>Additional details</legend>{@render choices('details', v.details)}</fieldset>
				{#snippet t3()}<textarea id="bf-shape_note" name="shape_note" bind:value={d.shape_note}></textarea>{/snippet}
				{@render field('shape_note', 'Anything else about the design', true, false, t3)}
				{@render nav()}
			</section>

			<section class="bf__step" hidden={at !== 4} aria-labelledby="bf-h4">
				{@render head(4, 'What fabrics and colours would you prefer?')}
				<fieldset class="bf__group"><legend>Fabric</legend>{@render choices('fabric', v.fabrics)}</fieldset>
				<fieldset class="bf__group"><legend>Colour</legend>{@render choices('color', v.colors, 'checkbox', true)}</fieldset>
				{#snippet t4()}<textarea id="bf-fabric_note" name="fabric_note" bind:value={d.fabric_note}></textarea>{/snippet}
				{@render field('fabric_note', 'Fabric, texture and colour preferences', true, false, t4)}
				{#if max > 0}
					<div class="bf__group">
						<h3>Reference images</h3>
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<div class={['drop', over && 'is-over']} ondragover={(e) => { e.preventDefault(); over = true; }} ondragleave={() => (over = false)} ondrop={(e) => { e.preventDefault(); over = false; addFiles([...e.dataTransfer.files]); }}>
							<span>Add photographs or inspiration images</span>
							<span class="small quiet">Up to {max} images. Only our design team can open them.</span>
							<input type="file" accept="image/*" multiple aria-label="Add photographs or inspiration images" onchange={(e) => { addFiles([...e.currentTarget.files]); e.currentTarget.value = ''; }} />
						</div>
						<ul class="thumbs">
							{#each files as f, i (f.url)}
								<li><img src={f.url} alt={f.name} /><button type="button" aria-label="Remove {f.name}" onclick={() => (files = files.filter((_, k) => k !== i))}><Icon name="close" style="width:16px" /></button></li>
							{/each}
						</ul>
						<p class="err" role="alert" hidden={!fileErr}>{fileErr}</p>
					</div>
				{:else}
					{#snippet t4b()}<textarea id="bf-image_links" name="image_links" bind:value={d.image_links}></textarea>{/snippet}
					{@render field('image_links', 'Links to reference images', true, false, t4b)}
				{/if}
				<p class="note">{v.fabric_notice}</p>
				{@render nav()}
			</section>

			<section class="bf__step" hidden={at !== 5} aria-labelledby="bf-h5">
				{@render head(5, 'How shall we handle measurements?', 'You do not need any measurements to send this request.')}
				<fieldset class="bf__group">
					<legend class="vh">Measurements</legend>
					<div class="choices" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))">
						{#each [HAVE, 'I would like assistance with measurements', 'I would prefer a fitting consultation'] as c}
							<label class="choice"><input type="radio" name="measure_choice" value={c} bind:group={d.measure_choice} /><span>{c}</span></label>
						{/each}
					</div>
				</fieldset>
				{#if d.measure_choice === HAVE}
					<div style="display:grid;gap:30px">
						<div class="seg" role="group" aria-label="Unit" style="justify-self:start">
							<button type="button" aria-pressed={unit === 'cm'} onclick={() => setUnit('cm')}>Centimetres</button>
							<button type="button" aria-pressed={unit === 'in'} onclick={() => setUnit('in')}>Inches</button>
						</div>
						<div class="grid2">
							{#each MEASURES as [k, label]}
								<div class="field"><label for="bf-{k}">{label} <span class="opt">({unit})</span></label><input id="bf-{k}" name={k} type="text" inputmode="decimal" autocomplete="off" bind:value={d[k]} aria-invalid={!!bad[k]} /></div>
							{/each}
						</div>
						<details class="acc" style="border-bottom:1px solid var(--line)">
							<summary style="display:flex;justify-content:space-between;align-items:center;min-height:58px;cursor:pointer;list-style:none">How to measure<Icon name="plus" /></summary>
							<div style="padding-block:10px 28px"><MeasureGuide /></div>
						</details>
					</div>
				{/if}
				<p class="note">{v.measure_notice}</p>
				{@render nav()}
			</section>

			<section class="bf__step" hidden={at !== 6} aria-labelledby="bf-h6">
				{@render head(6, 'What budget range would you like us to work within?')}
				<fieldset class="bf__group"><legend class="vh">Budget</legend>{@render choices('budget', v.budgets, 'radio')}</fieldset>
				<div class="grid2">
					<div class="field"><label for="bf-event_date">Event date <span class="opt">(optional)</span></label><input id="bf-event_date" name="event_date" type="date" bind:value={d.event_date} /></div>
					<div class="field"><label for="bf-delivery_date">Preferred delivery date <span class="opt">(optional)</span></label><input id="bf-delivery_date" name="delivery_date" type="date" bind:value={d.delivery_date} /></div>
					<div class="field span2"><label for="bf-timing_note">Additional comments <span class="opt">(optional)</span></label><textarea id="bf-timing_note" name="timing_note" bind:value={d.timing_note}></textarea></div>
				</div>
				<p class="note">{v.price_notice}</p>
				{@render nav()}
			</section>

			<section class="bf__step" hidden={at !== 7} aria-labelledby="bf-h7">
				{@render head(7, 'Where can we reach you?')}
				<div class="grid2">
					<div class="field"><label for="bf-name">Full name</label><input id="bf-name" name="name" type="text" autocomplete="name" required bind:value={d.name} aria-invalid={!!bad.name} /></div>
					<div class="field"><label for="bf-email">Email address</label><input id="bf-email" name="email" type="email" autocomplete="email" required bind:value={d.email} aria-invalid={!!bad.email} /></div>
					<div class="field field--country">
						<label for="bf-country">Country</label>
						<select id="bf-country" name="country" autocomplete="country" required bind:value={d.country} aria-invalid={!!bad.country}>
							<option value="">Choose a country</option>
							{#each COUNTRIES as [code, name]}<option value={code}>{name}</option>{/each}
						</select>
					</div>
					<div class="field"><label for="bf-phone">Phone number{#if d.contact_by !== 'Phone'}{' '}<span class="opt">(optional)</span>{/if}</label><input id="bf-phone" name="phone" type="tel" autocomplete="tel" bind:value={d.phone} aria-invalid={!!bad.phone} /></div>
				</div>
				<fieldset class="bf__group">
					<legend>How do you prefer to be contacted?</legend>
					<div class="choices">
						<label class="choice"><input type="radio" name="contact_by" value="Email" bind:group={d.contact_by} /><span>Email</span></label>
						<label class="choice"><input type="radio" name="contact_by" value="Phone" bind:group={d.contact_by} /><span>Phone</span></label>
					</div>
				</fieldset>
				<div class="field"><label for="bf-notes">Additional notes <span class="opt">(optional)</span></label><textarea id="bf-notes" name="notes" bind:value={d.notes}></textarea></div>
				<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" bind:value={d.website} />
				<label class="check"><input type="checkbox" name="consent" required bind:checked={d.consent} aria-invalid={!!bad.consent} /><span>{@html v.consent}</span></label>
				{@render nav()}
			</section>

			<section class="bf__step" hidden={at !== 8} aria-labelledby="bf-h8">
				{@render head(8, 'Your vision, so far', 'Check each part, and edit anything before you send it.')}
				<div class="review">
					{#each review as { name, i, r }}
						<div>
							<h3>{name}</h3>
							<button type="button" aria-label="Edit: {name}" onclick={() => show(i + 1)}>Edit</button>
							{#if !r.length}<p class="quiet">Nothing added. We can decide together.</p>{/if}
							{#each r as [l, val]}<p><span class="quiet">{r.length === 1 && i < 2 ? '' : l.replace(/\?$/, '') + ': '}</span>{val}</p>{/each}
						</div>
					{/each}
				</div>
				<p class="err" role="alert" hidden={!err}>{err}</p>
				<div class="bf__nav">
					<button class="link cta" type="button" onclick={() => show(7)}>Back</button>
					<button class={['btn', sending && 'is-busy']} type="submit" disabled={sending}><span>{sending ? 'Sending your request' : 'Submit your bespoke request'}</span></button>
				</div>
			</section>
		</div>
	</form>
</div>
