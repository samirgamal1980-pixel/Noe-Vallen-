const CTA_LINKS = {
	hero: [['link1', 'cta1', '/'], ['link2', 'cta2', '/']],
	'editorial-feature': [['link', 'cta', '/']],
	'collection-stories': [['link', 'cta', '/collections']],
	'bespoke-feature': [['link', 'cta', '/bespoke']],
	'bespoke-process': [['link', 'cta', '/bespoke-request']],
	'intro-text': [['link', 'cta', '/']]
};

export function sectionPaths(section) {
	const paths = (CTA_LINKS[section.type] || []).map(([link, , fallback]) => section.settings?.[link] || fallback);
	if (section.type === 'split-panels' || section.type === 'custom-blocks') {
		for (const item of section.items || []) paths.push(item.link || '/');
	} else if (section.type === 'collection-stories') {
		for (const item of section.items || []) {
			if (item.collection) paths.push(`/collections/${item.collection}`);
			paths.push(item.link || '/collections');
		}
	}
	return paths;
}

export function filterSectionLinks(section, blocked) {
	for (const [link, cta, fallback] of CTA_LINKS[section.type] || []) {
		if (blocked(section.settings[link] || fallback)) section.settings[cta] = '';
	}
	if (section.type === 'split-panels') {
		section.items = section.items.filter((item) => !blocked(item.link || '/'));
	} else if (section.type === 'custom-blocks') {
		section.items = section.items.filter((item) => item.kind !== 'button' || !blocked(item.link));
	} else if (section.type === 'collection-stories') {
		section.items = section.items.filter((item) =>
			!(item.collection && blocked(`/collections/${item.collection}`))
			&& (item.cat || !blocked(item.link || '/collections')));
	}
}
