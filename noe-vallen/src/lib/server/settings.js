// Shop settings, stored in the settings table as three groups and edited in Admin → Settings.
import { sql } from './db.js';
import { visibilityEnabled } from './storefront-visibility.js';

export const STATUSES = ['New Request', 'Under Review', 'Consultation Required', 'Proposal Sent', 'Awaiting Customer Approval', 'Approved', 'In Production', 'Completed', 'Declined'];

const story = (item, title, text, link) => ({ item, title, text, cta: 'Discover the collection', link, image: null });

export const DEFAULTS = {
	storefront: {},
	menu_visibility: {},
	site: {
		wordmark: 'NOE VALLEN',
		seo_description: 'Contemporary clothing for women and men, with a bespoke dress service.',
		logo: null,
		instagram: '',
		pinterest: '',
		tiktok: '',
		colours: { ivory: '#F5F2EC', beige: '#E5DED3', ink: '#22211F', taupe: '#9D958A', taupe_text: '#6B645A', white: '#FFFFFF', champagne: '#DCCFB8', stone: '#D3CABC', error: '#8A2A1E' },
		announce_show: true,
		announce_text: 'Discover the latest collection.',
		announce_link: '/collections/new-arrivals',
		quick_add: true,
		delivery_note: 'Delivery costs for your address are shown at checkout, before you pay.',
		low_stock: 3,
		filters: [
			{ key: 'garment-type', label: 'Garment type' },
			{ key: 'material', label: 'Material' },
			{ key: 'occasion', label: 'Occasion' },
			{ key: 'length', label: 'Length' },
			{ key: 'fit', label: 'Fit' }
		],
		sizes_women: 'Size|EU|Bust|Waist|Hips\nXS|34|80-83|61-64|87-90\nS|36|84-87|65-68|91-94\nM|38|88-91|69-72|95-98\nL|40|92-96|73-77|99-103\nXL|42|97-102|78-83|104-109',
		sizes_men: 'Size|EU|Chest|Waist|Hips\nXS|44|86-89|73-76|89-92\nS|46|90-94|77-81|93-96\nM|48|95-99|82-86|97-100\nL|50|100-104|87-91|101-105\nXL|52|105-110|92-97|106-110',
		sizes_note: 'Example measurements. Replace them with your own size chart before launch.',
		cookie_banner: true,
		cookie_text: 'We use essential cookies to run the shop. Optional analytics and marketing are only used with your permission. You can change your choices at any time.',
		show_demo: true,
		demo_notice: 'Demo content: the products, prices, texts and computer-made images are placeholders.',
		stories: [
			story('Women', 'The Evening Collection', 'Long lines and quiet surfaces, for rooms lit low.', '/collections/the-evening-collection'),
			story('Men', 'Modern Tailoring', 'Jackets, trousers and coats cut to be worn often.', '/collections/modern-tailoring'),
			story('Collections', 'The Signature Collection', 'The pieces that say the most with the least.', '/collections/the-signature-collection')
		],
		store: { name: 'NOE VALLEN', email: '', phone: '', address: '' },
		currency: 'USD',
		locale: 'en-IE'
	},
	shipping: {
		countries: ['NL', 'BE', 'LU', 'DE', 'FR', 'AT', 'IT', 'ES', 'PT', 'IE', 'DK', 'SE', 'FI'],
		rates: [
			{ id: 'standard', name: 'Standard delivery', note: '[Delivery time]', translations: { ar: { name: 'التوصيل العادي', note: '[مدة التوصيل]' } }, price: 0, free_over: null, countries: [] },
			{ id: 'express', name: 'Express delivery', note: '[Delivery time]', translations: { ar: { name: 'التوصيل السريع', note: '[مدة التوصيل]' } }, price: 2500, free_over: null, countries: [] }
		]
	},
	bespoke: {
		retentionMonths: 24,
		deposit: 50,
		teamEmail: '',
		contactEmail: '',
		notify: {
			'Under Review': false,
			'Consultation Required': true,
			'Proposal Sent': true,
			'Awaiting Customer Approval': true,
			Approved: true,
			'In Production': true,
			Completed: true,
			Declined: false
		}
	}
};

let cache = null;
let at = 0;

/** All settings, defaults filled in. Cached unless website-wide visibility is enabled. */
export async function settings() {
	if (!visibilityEnabled() && cache && Date.now() - at < 15000) return cache;
	const rows = await sql`select key, value from settings`;
	const got = Object.fromEntries(rows.map((r) => [r.key, r.value]));
	const out = {};
	for (const [k, d] of Object.entries(DEFAULTS)) {
		const v = got[k] && typeof got[k] === 'object' ? got[k] : {};
		out[k] = { ...d, ...v };
		for (const [kk, dv] of Object.entries(d)) {
			if (dv && typeof dv === 'object' && !Array.isArray(dv) && v[kk] && typeof v[kk] === 'object') out[k][kk] = { ...dv, ...v[kk] };
		}
	}
	cache = out;
	at = Date.now();
	return out;
}

export async function saveSettings(key, value) {
	await sql`insert into settings (key, value, updated_at) values (${key}, ${sql.json(value)}, now())
		on conflict (key) do update set value = excluded.value, updated_at = now()`;
	cache = null;
}

export const forget = () => {
	cache = null;
};
