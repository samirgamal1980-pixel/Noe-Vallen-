<script>
	import Icon from './Icon.svelte';
	import { wish, toggleWish } from '$lib/state.svelte.js';
	let { id, title, class: cls = '' } = $props();
	let pop = $state(false);
	const on = $derived(wish.ids.includes(id));
	function click(e) {
		e.preventDefault();
		pop = false;
		if (toggleWish(id)) requestAnimationFrame(() => (pop = true));
	}
</script>

<button class={[`icon-btn wish ${cls}`, pop && 'is-pop']} type="button" aria-pressed={on} aria-label="Save {title} to your wishlist" onclick={click}><Icon name="heart" /></button>
