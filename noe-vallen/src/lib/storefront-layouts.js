const slot = (id, label, optional = false) => ({ id, label, optional });

export const STOREFRONT_LAYOUTS = {
	product: { title: 'Product pages', routes: ['/products/[slug]'], slots: [
		slot('top', 'Before product'), slot('product', 'Product and purchase controls'),
		slot('look', 'Complete the look', true), slot('reviews', 'Reviews', true),
		slot('related', 'You may also like', true), slot('recent', 'Recently viewed', true), slot('bottom', 'End of page')
	] },
	collection: { title: 'Collection pages', routes: ['/collections/[slug]'], slots: [
		slot('top', 'Before collection'), slot('image', 'Collection image', true), slot('products', 'Products and filters'),
		slot('recent', 'Recently viewed', true), slot('bottom', 'End of page')
	] },
	journal: { title: 'Journal index', routes: ['/journal'], slots: [
		slot('top', 'Before journal'), slot('stories', 'Journal stories'), slot('newsletter', 'Newsletter', true), slot('bottom', 'End of page')
	] },
	article: { title: 'Journal articles', routes: ['/journal/[slug]'], slots: [
		slot('top', 'Before article'), slot('article', 'Article content'), slot('more', 'More from the journal', true), slot('bottom', 'End of page')
	] },
	search: { title: 'Search', routes: ['/search'], slots: [
		slot('top', 'Before search'), slot('results', 'Search results'), slot('reads', 'Journal and page results', true), slot('bottom', 'End of page')
	] },
	bag: { title: 'Shopping bag', routes: ['/bag'], slots: [
		slot('top', 'Before bag'), slot('bag', 'Shopping bag and checkout link'), slot('look', 'Complete the look', true), slot('bottom', 'End of page')
	] },
	checkout: { title: 'Checkout', routes: ['/checkout'], slots: [slot('top', 'Before checkout'), slot('bottom', 'End of page')] },
	account: { title: 'Account pages', routes: ['/account', '/account/orders', '/account/bespoke', '/account/details', '/account/login', '/account/register', '/account/forgot', '/account/reset'], slots: [slot('top', 'Before account'), slot('bottom', 'End of page')] },
	other: { title: 'Other shop pages', routes: ['/country-region', '/order/[number]', '/forms/contact', '/forms/newsletter', '/forms/notify', '/forms/track', '/newsletter/confirm', '/newsletter/unsubscribe', '/checkout-reminders/unsubscribe'], slots: [slot('top', 'Before content'), slot('bottom', 'End of page')] }
};

export function storefrontLayoutForRoute(routeId) {
	const route = (routeId || '').replace('/(shop)', '').replace('/(in)', '');
	return Object.keys(STOREFRONT_LAYOUTS).find((key) => STOREFRONT_LAYOUTS[key].routes.includes(route)) || null;
}

export function storefrontSlotVisible(config, slotId) {
	return config?.[slotId]?.enabled !== false;
}
