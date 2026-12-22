<script>
	import ProductView from '$lib/components/ProductView.svelte';
	let { data, form } = $props();
</script>

{#key data.product.id}<ProductView {data} {form} />{/key}
