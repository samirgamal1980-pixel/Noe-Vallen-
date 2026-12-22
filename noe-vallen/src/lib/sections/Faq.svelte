<script>
	import Icon from '$lib/components/Icon.svelte';
	let { s } = $props();
	const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').trim();
	const ld = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'FAQPage',
			mainEntity: s.items.map((b) => ({ '@type': 'Question', name: b.q, acceptedAnswer: { '@type': 'Answer', text: strip(b.a) } }))
		}).replace(/</g, '\\u003c')
	);
</script>

<div class="acc" style="max-width:820px">
	{#each s.items as b}
		<details><summary><h2 style="font:inherit">{b.q}</h2><Icon name="plus" /></summary><div class="acc__body rte" style="font-size:16px">{@html b.a}</div></details>
	{/each}
</div>
<svelte:head>{@html `<script type="application/ld+json">${ld}</script>`}</svelte:head>
