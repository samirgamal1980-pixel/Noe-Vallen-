<script>
	import { page } from '$app/state';
	import Sections from '$lib/sections/Sections.svelte';
	let { slot } = $props();
	const sections = $derived(page.data.storefrontSlots?.[slot] || []);
</script>

{#if sections.length}<Sections {sections} />{/if}
