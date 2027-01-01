// Page sections: what each one is called and which settings it has. The admin page editor
// builds its forms from this list; the shop renders each type with src/lib/sections/<type>.svelte.
const bg = (d = '', ink = false, white = true) => ({
	type: 'select',
	label: 'Background',
	default: d,
	options: { '': 'Ivory', 's--beige': 'Beige', ...(white ? { 's--white': 'White' } : {}), ...(ink ? { 's--ink': 'Charcoal' } : {}) }
});
const space = { type: 'select', label: 'Spacing', default: 's', options: { s: 'Generous', 's--tight': 'Compact' } };
export const safeBlockLink = (url) => /^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(url || '');
export const invalidBlockLink = (sections) => sections.some((section) => section.type === 'custom-blocks' && section.items.some((item) => item.kind === 'button' && item.link && !safeBlockLink(item.link)));

export const SECTIONS = {
	'custom-blocks': {
		title: 'Custom block section',
		fields: {
			heading: { type: 'text', label: 'Section heading' },
			layout: { type: 'select', label: 'Layout', default: 'stack', options: { stack: 'Stacked', columns: 'Columns' } },
			tone: bg('', true),
			spacing: space
		},
		item: {
			title: 'Block',
			fields: {
				kind: { type: 'select', label: 'Block type', default: 'text', options: { text: 'Text', image: 'Image', button: 'Button' } },
				text: { type: 'textarea', label: 'Text or button label' },
				image: { type: 'image', label: 'Image' },
				link: { type: 'link', label: 'Button link' }
			}
		}
	},
	hero: {
		title: 'Campaign hero',
		fields: {
			image: { type: 'image', label: 'Campaign photograph', help: 'Landscape, at least 2400 px wide.' },
			image_mobile: { type: 'image', label: 'Photograph for phones', help: 'Optional. Portrait, at least 1440 px tall.' },
			video: { type: 'text', label: 'Video address instead of the photograph', help: 'Optional. A short silent MP4 that loops, as a full https:// address.' },
			heading: { type: 'text', label: 'Headline', default: 'Beyond the Ordinary.' },
			text: { type: 'text', label: 'Supporting text', default: 'A considered expression of modern elegance.' },
			cta1: { type: 'text', label: 'First link text' },
			link1: { type: 'link', label: 'First link' },
			cta2: { type: 'text', label: 'Second link text' },
			link2: { type: 'link', label: 'Second link' },
			height: { type: 'select', label: 'Height', default: 'full', options: { full: 'Full screen', mid: 'Tall', low: 'Short' } },
			tone: { type: 'select', label: 'Text colour', default: 'dark', options: { dark: 'Charcoal, for pale photographs', light: 'Ivory, for dark photographs' } },
			overlay: { type: 'bool', label: 'Place the header over the photograph', default: false, help: 'Use only on the first section of a page.' }
		}
	},
	'split-panels': {
		title: 'Women and Men panels',
		fields: {},
		item: {
			title: 'Panel',
			max: 2,
			fields: {
				image: { type: 'image', label: 'Photograph' },
				title: { type: 'text', label: 'Title', default: 'Women' },
				cta: { type: 'text', label: 'Link text', default: 'Discover the Collection →' },
				link: { type: 'link', label: 'Link' },
				tone: { type: 'select', label: 'Text colour', default: 'dark', options: { dark: 'Charcoal', light: 'Ivory' } }
			}
		}
	},
	'product-rail': {
		title: 'Product rail',
		fields: {
			collection: { type: 'category', label: 'Collection' },
			heading: { type: 'text', label: 'Heading', default: 'New Arrivals' },
			cta: { type: 'text', label: 'Link text', default: 'View all' },
			limit: { type: 'number', label: 'Products shown', default: 8, min: 4, max: 12 },
			tone: bg()
		}
	},
	'editorial-feature': {
		title: 'Editorial feature',
		fields: {
			image: { type: 'image', label: 'Photograph' },
			ratio: { type: 'select', label: 'Photograph shape', default: 'r45', options: { r45: 'Portrait', r11: 'Square', r32: 'Landscape' } },
			heading: { type: 'text', label: 'Heading', default: 'Designed with Intention. Made to Endure.' },
			text: { type: 'rich', label: 'Text' },
			cta: { type: 'text', label: 'Link text' },
			link: { type: 'link', label: 'Link' },
			flip: { type: 'bool', label: 'Photograph on the other side', default: false },
			bleed: { type: 'bool', label: 'Run the photograph to the edge', default: true },
			tone: bg('', true)
		}
	},
	'collection-stories': {
		title: 'Featured collections',
		fields: { heading: { type: 'text', label: 'Heading', default: 'Collections' }, cta: { type: 'text', label: 'Link text' }, link: { type: 'link', label: 'Link' }, tone: bg() },
		item: {
			title: 'Collection',
			fields: {
				collection: { type: 'category', label: 'Collection' },
				image: { type: 'image', label: 'Photograph' },
				title: { type: 'text', label: 'Title' },
				text: { type: 'textarea', label: 'Introduction' },
				link: { type: 'link', label: 'Other link' }
			}
		}
	},
	'signature-pieces': {
		title: 'Signature pieces',
		fields: {
			collection: { type: 'category', label: 'Collection' },
			heading: { type: 'text', label: 'Heading', default: 'Signature Pieces' },
			cta: { type: 'text', label: 'Link text', default: 'View all' },
			limit: { type: 'number', label: 'Products shown', default: 3, min: 3, max: 9, step: 3 },
			tone: bg()
		}
	},
	'bespoke-feature': {
		title: 'Bespoke feature',
		fields: {
			heading: { type: 'text', label: 'Heading', default: 'Made for You. Created to Be Yours.' },
			text: { type: 'textarea', label: 'Text' },
			cta: { type: 'text', label: 'Button text', default: 'Explore bespoke dressing' },
			link: { type: 'link', label: 'Link' },
			image1: { type: 'image', label: 'Wide photograph' },
			image2: { type: 'image', label: 'Detail photograph' },
			tone: bg('s--beige', true)
		}
	},
	'journal-feature': {
		title: 'Journal',
		fields: {
			heading: { type: 'text', label: 'Heading', default: 'The Journal' },
			cta: { type: 'text', label: 'Link text', default: 'Read the journal' },
			limit: { type: 'number', label: 'Articles shown', default: 5, min: 2, max: 8 }
		}
	},
	newsletter: {
		title: 'Newsletter',
		fields: {
			heading: { type: 'text', label: 'Heading', default: 'Letters from the House.' },
			text: { type: 'text', label: 'Text', default: 'Discover new collections, stories, and selected releases.' },
			note: { type: 'text', label: 'Privacy note', default: 'You can unsubscribe from any letter.' },
			tone: bg('', true)
		}
	},
	'category-index': {
		title: 'Shop by category',
		fields: { heading: { type: 'text', label: 'Heading', default: 'Shop by category' }, tone: bg('', true) },
		item: { title: 'Category', fields: { collection: { type: 'category', label: 'Collection' }, title: { type: 'text', label: 'Title' } } }
	},
	'intro-text': {
		title: 'Introduction',
		fields: {
			heading: { type: 'text', label: 'Page title', help: 'Use when this is the first section of a page.' },
			text: { type: 'textarea', label: 'Text' },
			cta: { type: 'text', label: 'Link text' },
			link: { type: 'link', label: 'Link' },
			space,
			tone: bg('', true, false)
		}
	},
	'recently-viewed': {
		title: 'Recently viewed',
		fields: { heading: { type: 'text', label: 'Heading', default: 'Recently viewed' }, limit: { type: 'number', label: 'Products shown', default: 4, min: 2, max: 8 } }
	},
	'image-mosaic': {
		title: 'Photograph mosaic',
		fields: { heading: { type: 'text', label: 'Heading' }, space },
		item: { title: 'Photograph', fields: { image: { type: 'image', label: 'Photograph' } } }
	},
	'bespoke-process': {
		title: 'Bespoke process',
		fields: {
			heading: { type: 'text', label: 'Heading', default: 'The Art of Creating Something Yours' },
			note: { type: 'textarea', label: 'Timing note' },
			cta: { type: 'text', label: 'Button text' },
			link: { type: 'link', label: 'Link' },
			tone: bg('', true, false)
		},
		item: { title: 'Step', fields: { title: { type: 'text', label: 'Title' }, text: { type: 'textarea', label: 'Text' } } }
	},
	'bespoke-terms': {
		title: 'Bespoke terms',
		fields: { heading: { type: 'text', label: 'Heading', default: 'Before you commit' }, tone: bg('s--beige') },
		item: { title: 'Topic', fields: { title: { type: 'text', label: 'Title' }, text: { type: 'rich', label: 'Text' } } }
	},
	faq: {
		title: 'Questions',
		fields: {},
		item: { title: 'Question', fields: { q: { type: 'text', label: 'Question' }, a: { type: 'rich', label: 'Answer' } } }
	},
	'size-guide': {
		title: 'Size guide',
		fields: { text: { type: 'text', label: 'Introduction', default: 'Measure close to the body, over light clothing. If you are between two sizes, the fit note on each product page says which to choose.' } }
	},
	'contact-form': {
		title: 'Contact',
		fields: {
			details: { type: 'rich', label: 'Contact details' },
			topics: { type: 'textarea', label: 'Topics, one per line', default: 'An order\nA product or size\nReturns and exchanges\nBespoke dressing\nPress\nSomething else' }
		}
	},
	'cookie-settings': { title: 'Cookie settings', fields: {} },
	'track-order': {
		title: 'Track your order',
		fields: { text: { type: 'text', label: 'Introduction', default: 'Follow your parcel from our door to yours.' }, help: { type: 'rich', label: 'Other ways to track' } }
	},
	wishlist: { title: 'Wishlist', fields: {} },
	'bespoke-received': { title: 'Bespoke request received', fields: {} },
	'bespoke-form': {
		title: 'Bespoke request form',
		fields: {
			occasions: { type: 'textarea', label: 'Occasions, one per line', default: 'Evening Event\nWedding Guest\nEngagement\nFormal Event\nGraduation\nBirthday\nSpecial Celebration\nEveryday Luxury\nOther' },
			lengths: { type: 'textarea', label: 'Lengths', default: 'Mini\nKnee-Length\nMidi\nMaxi\nFloor-Length' },
			necklines: { type: 'textarea', label: 'Necklines', default: 'Strapless\nSweetheart\nSquare\nV-Neck\nHigh Neck\nOff-Shoulder\nOne-Shoulder\nOther' },
			sleeves: { type: 'textarea', label: 'Sleeves', default: 'Sleeveless\nShort Sleeves\nLong Sleeves\nOff-Shoulder\nCustom' },
			fits: { type: 'textarea', label: 'Fits', default: 'Fitted\nRelaxed\nA-Line\nMermaid\nStructured\nFlowing\nCustom' },
			details: { type: 'textarea', label: 'Details', default: 'Slit\nDraping\nPleats\nEmbroidery\nBeading\nLace\nOpen Back\nTrain\nOther' },
			fabrics: { type: 'textarea', label: 'Fabrics', default: 'Silk\nSatin\nChiffon\nCrepe\nVelvet\nLace\nOrganza\nTulle\nOther' },
			colors: {
				type: 'textarea',
				label: 'Colours, one per line, optionally with a swatch: Ivory: #EFE9DC',
				default: 'Black: #1B1A19\nIvory: #EFE9DC\nWhite: #FFFFFF\nChampagne: #D3C09E\nBeige: #D8CBB6\nBrown: #5B4334\nBurgundy: #4F1F26\nRed: #8E1F22\nNavy: #20283A\nPastels: #D9CBD0\nCustom Colour'
			},
			budgets: { type: 'textarea', label: 'Budget ranges', default: 'Up to €1,000\n€1,000 to €2,500\n€2,500 to €5,000\nAbove €5,000\nI would like your advice' },
			fabric_notice: { type: 'textarea', label: 'Note under fabrics', default: 'Fabric availability and final selections are confirmed by our design team before anything is made.' },
			measure_notice: { type: 'textarea', label: 'Note under measurements', default: 'Measurements are optional at this stage. They are kept private, used only for your dress, and seen only by the people working on it.' },
			price_notice: { type: 'textarea', label: 'Note under budget', default: 'Final pricing and feasibility depend on the complexity of the design, the materials and production availability. You receive a personal quotation before you decide.' },
			consent: { type: 'rich', label: 'Consent text', default: 'I agree that my details, measurements and images are used to review and answer this request, as described in the <a href="/privacy-policy">Privacy Policy</a>.' },
			max_images: { type: 'number', label: 'Reference images allowed', default: 6, min: 0, max: 10 },
			received: { type: 'link', label: 'Page shown after sending', default: '/bespoke-received' }
		},
		item: { title: 'Style', fields: { title: { type: 'text', label: 'Name' }, image: { type: 'image', label: 'Photograph (replaces the sketch)' } } }
	}
};

/** A section's settings with every default filled in. */
export function withDefaults(type, settings = {}) {
	const def = SECTIONS[type];
	if (!def) return settings;
	const out = { ...settings };
	for (const [k, f] of Object.entries(def.fields)) if (out[k] === undefined) out[k] = f.default ?? (f.type === 'bool' ? false : f.type === 'image' ? null : '');
	return out;
}
export function itemDefaults(type, item = {}) {
	const def = SECTIONS[type]?.item;
	if (!def) return item;
	const out = { ...item };
	for (const [k, f] of Object.entries(def.fields)) if (out[k] === undefined) out[k] = f.default ?? (f.type === 'image' ? null : '');
	return out;
}
