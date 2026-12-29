// Match the original demo assets exactly so later media uploads remain visible.
const CAMPAIGN_IMAGES = {
	'demo-hero-8f97968b': 'hero',
	'demo-hero-m-a62444fb': 'hero-m',
	'demo-women-6fcff2bb': 'women',
	'demo-men-1da7065e': 'men',
	'demo-signature-f0fd9be0': 'signature',
	'demo-essential-e58a4836': 'essential',
	'demo-tailoring-50166445': 'tailoring',
	'demo-tailoring.webp': 'tailoring',
	'demo-evening-d6027d05': 'evening',
	'demo-atelier-1-eb160d72': 'atelier-1',
	'demo-atelier-2-d61bd96a': 'atelier-2',
	'demo-bespoke-hero-b25cdf95': 'bespoke-hero',
	'demo-bespoke-hero-m-0ce4b83a': 'bespoke-hero-m',
	'demo-journal-the-bespoke-experience-3ec1046f': 'journal-the-bespoke-experience',
	'demo-journal-the-art-of-modern-dressing-ac544eac': 'journal-the-art-of-modern-dressing',
	'demo-journal-timeless-wardrobe-essentials-c7c325e7': 'journal-timeless-wardrobe-essentials',
	'demo-journal-the-craft-behind-our-collections-5661b6bc': 'journal-the-craft-behind-our-collections',
	'demo-journal-styling-and-fashion-inspiration-0704a5cd': 'journal-styling-and-fashion-inspiration'
};

export function campaignImage(media) {
	const key = media?.path?.startsWith('demo/') ? media.path.slice(5) : media?.path;
	const name = Object.hasOwn(CAMPAIGN_IMAGES, key) ? CAMPAIGN_IMAGES[key] : undefined;
	if (!name) return media;
	return {
		...media,
		path: `demo-nv-${name}.webp`,
		...(name === 'tailoring' ? { alt: 'A pink satin slip dress on a mannequin' } : {})
	};
}
