<script>
	/** A modal dialog. Closes with Escape, the backdrop, or by setting open to false. */
	let { open = $bindable(false), class: cls = '', label, id = undefined, onopen = undefined, children } = $props();
	let el = $state();

	$effect(() => {
		if (!el) return;
		if (open && !el.open) {
			el.showModal();
			document.documentElement.style.overflow = 'hidden';
			onopen?.(el);
		} else if (!open && el.open) el.close();
	});
	function closed() {
		open = false;
		if (!document.querySelector('dialog[open]')) document.documentElement.style.overflow = '';
	}
	function click(e) {
		if (e.target !== el) return;
		const r = el.getBoundingClientRect();
		if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) open = false;
	}
</script>

<dialog bind:this={el} class={cls} aria-label={label} {id} onclose={closed} onclick={click}>
	{@render children()}
</dialog>
