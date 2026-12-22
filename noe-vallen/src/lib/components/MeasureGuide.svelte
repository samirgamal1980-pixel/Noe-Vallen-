<script>
	const steps = [
		['Shoulder width', 'From the edge of one shoulder to the other, straight across the back.'],
		['Bust', 'Around the fullest part, with the tape level at the back.'],
		['Waist', 'Around the narrowest part, without pulling the tape tight.'],
		['Hips', 'Around the fullest part, feet together.'],
		['Dress length', 'From the top of the shoulder to where you want the hem to fall.'],
		['Height', 'Without shoes, from the floor to the top of the head.']
	];
</script>

<div class="measure-fig">
	<svg viewBox="0 0 300 460" role="img" aria-label="Figure showing where to measure shoulders, bust, waist, hips, length and height" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
		<path d="M134 40c-9-4-13-14-11-24 2-9 10-13 19-13s17 4 19 13c2 10-2 20-11 24v15c2 7 20 10 32 16 9 5 12 15 13 26l9 62 12 58M134 40v15c-2 7-20 10-32 16-9 5-12 15-13 26l-9 62-12 58M108 108c3 18 8 28 8 46 0 22-16 38-19 66-3 34 8 78 12 118 3 34 1 62 4 100M176 108c-3 18-8 28-8 46 0 22 16 38 19 66 3 34-8 78-12 118-3 34-1 62-4 100M142 250c-3 60-9 120-12 188M142 250c3 60 9 120 12 188" />
		<g stroke-dasharray="4 4"><path d="M102 72h80M106 116h72M114 156h56M96 222h92M232 58v330M268 4v446" /></g>
		<path d="M227 58h10M227 388h10M263 4h10M263 450h10" />
		<g fill="currentColor" stroke="none" font-family="inherit" font-size="15"><text x="76" y="62">1</text><text x="64" y="121">2</text><text x="96" y="161">3</text><text x="78" y="227">4</text><text x="240" y="228">5</text><text x="276" y="228">6</text></g>
	</svg>
	<ol class="rte" style="list-style:decimal;padding-inline-start:20px;font-size:16px">
		{#each steps as [b, t]}<li><b>{b}</b> {t}</li>{/each}
	</ol>
</div>
