<script>
	import Img from '$lib/components/Img.svelte';
	let { s } = $props();
	let on = $state(0);
</script>

<div class="s {s.settings.tone}">
	<div class="wrap">
		<div class="cats">
			<div>
				<h2 class="lede" style="margin-block-end:20px">{s.settings.heading}</h2>
				<ul class="cats__list">
					{#each s.data.rows as r, i}
						<li onmouseenter={() => (on = i)} onfocusin={() => (on = i)}><a href={r.url}><span class="d2">{r.title}</span><sup aria-label="{r.count} {r.count === 1 ? 'piece' : 'pieces'}">{r.count}</sup></a></li>
					{/each}
				</ul>
			</div>
			<div class="cats__pic"><span class="media r34">{#each s.data.rows as r, i}<Img media={r.image} sizes="36vw" alt="" max={960} class={i === on ? 'is-on' : ''} />{/each}</span></div>
		</div>
	</div>
</div>
