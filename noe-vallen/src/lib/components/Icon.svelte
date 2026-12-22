<script>
	let { name, style = '' } = $props();
</script>

<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" {style}>
	{#if name === 'search'}<circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" />
	{:else if name === 'account'}<circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6" />
	{:else if name === 'heart'}<path d="M12 20C7 16.2 3.5 13 3.5 9.2A4.4 4.4 0 0 1 8 4.8c1.7 0 3.2 1 4 2.5.8-1.5 2.3-2.5 4-2.5a4.4 4.4 0 0 1 4.5 4.4C20.5 13 17 16.2 12 20Z" />
	{:else if name === 'bag'}<path d="M5 8.5h14l1 12H4l1-12Z" /><path d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4" />
	{:else if name === 'menu'}<path d="M3 8.5h18M3 15.5h18" />
	{:else if name === 'close'}<path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />
	{:else if name === 'plus'}<path d="M12 4v16M4 12h16" />
	{:else if name === 'minus'}<path d="M4 12h16" />
	{:else if name === 'arrow'}<path d="M3 12h18m-6-6 6 6-6 6" />
	{:else if name === 'prev'}<path d="M15 5 8 12l7 7" />
	{:else if name === 'next'}<path d="m9 5 7 7-7 7" />
	{:else if name === 'filter'}<path d="M3 8h18M3 16h18" /><circle cx="9" cy="8" r="2.2" fill="var(--ivory)" /><circle cx="15" cy="16" r="2.2" fill="var(--ivory)" />
	{/if}
</svg>
