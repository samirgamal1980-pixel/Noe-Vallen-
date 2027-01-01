<script>
	import Hero from './Hero.svelte';
	import SplitPanels from './SplitPanels.svelte';
	import ProductRail from './ProductRail.svelte';
	import EditorialFeature from './EditorialFeature.svelte';
	import CollectionStories from './CollectionStories.svelte';
	import SignaturePieces from './SignaturePieces.svelte';
	import BespokeFeature from './BespokeFeature.svelte';
	import JournalFeature from './JournalFeature.svelte';
	import Newsletter from './Newsletter.svelte';
	import CategoryIndex from './CategoryIndex.svelte';
	import IntroText from './IntroText.svelte';
	import RecentlyViewed from './RecentlyViewed.svelte';
	import ImageMosaic from './ImageMosaic.svelte';
	import BespokeProcess from './BespokeProcess.svelte';
	import BespokeTerms from './BespokeTerms.svelte';
	import Faq from './Faq.svelte';
	import SizeGuide from './SizeGuide.svelte';
	import ContactForm from './ContactForm.svelte';
	import CookieSettings from './CookieSettings.svelte';
	import TrackOrder from './TrackOrder.svelte';
	import Wishlist from './Wishlist.svelte';
	import BespokeReceived from './BespokeReceived.svelte';
	import BespokeForm from './BespokeForm.svelte';
	import CustomBlocks from './CustomBlocks.svelte';

	const MAP = {
		'custom-blocks': CustomBlocks,
		hero: Hero,
		'split-panels': SplitPanels,
		'product-rail': ProductRail,
		'editorial-feature': EditorialFeature,
		'collection-stories': CollectionStories,
		'signature-pieces': SignaturePieces,
		'bespoke-feature': BespokeFeature,
		'journal-feature': JournalFeature,
		newsletter: Newsletter,
		'category-index': CategoryIndex,
		'intro-text': IntroText,
		'recently-viewed': RecentlyViewed,
		'image-mosaic': ImageMosaic,
		'bespoke-process': BespokeProcess,
		'bespoke-terms': BespokeTerms,
		faq: Faq,
		'size-guide': SizeGuide,
		'contact-form': ContactForm,
		'cookie-settings': CookieSettings,
		'track-order': TrackOrder,
		wishlist: Wishlist,
		'bespoke-received': BespokeReceived,
		'bespoke-form': BespokeForm
	};
	let { sections, title = '' } = $props();
	const list = $derived(sections.map((s, i) => ({ s, key: s.id || i, C: MAP[s.type] })).filter((x) => x.C && x.s.enabled !== false));
</script>

{#each list as { s, key, C } (key)}
	<C {s} h1={!!s.h1} {title} />
{/each}
