<script>
	import Icon from '$lib/components/Icon.svelte';
	let { s } = $props();
</script>

<div class="s {s.settings.tone}">
	<div class="wrap">
		<div class="feature" style="align-items:start">
			<h2 class="d1">{s.settings.heading}</h2>
			<div class="acc">
				{#each s.items as b, i}
					<details open={i === 0}><summary><h3 style="font:inherit">{b.title}</h3><Icon name="plus" /></summary><div class="acc__body rte" style="font-size:16px">{@html b.text}</div></details>
				{/each}
			</div>
		</div>
	</div>
</div>
