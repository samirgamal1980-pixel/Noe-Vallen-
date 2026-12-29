// Image addresses. Every image is stored in the public "media" bucket in several widths,
// as <path>-<width>.webp. A media object: { id, path, width, height, widths, alt }.
import { env } from '$env/dynamic/public';

export const WIDTHS = [540, 960, 1600, 2400];

// Development-only preview of local artwork in static/demo/images; production keeps the uploaded images.
const PREVIEW =
	/^demo\/demo-(hero|hero-m|women|men|signature|essential|evening|atelier-1|atelier-2|bespoke-hero|bespoke-hero-m|journal-(?:the-bespoke-experience|the-art-of-modern-dressing|timeless-wardrobe-essentials|the-craft-behind-our-collections|styling-and-fashion-inspiration))-[0-9a-f]{8}$/;

function preview(m) {
	const name = import.meta.env?.DEV && m?.path?.match(PREVIEW)?.[1];
	return name ? { ...m, path: `demo-nv-${name}.webp` } : m;
}

export function src(m, w) {
	m = preview(m);
	if (!m?.path) return '';
	if (/^demo-[^/]+\.webp$/i.test(m.path)) return `/demo/images/${m.path}`;
	const list = m.widths?.length ? m.widths : [m.width];
	const pick = list.find((x) => x >= w) || list[list.length - 1];
	return `${env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${m.path}-${pick}.webp`;
}

/** srcset up to a maximum width. */
export function srcset(m, max = 2400) {
	m = preview(m);
	if (!m?.path) return '';
	if (/^demo-[^/]+\.webp$/i.test(m.path)) return `/demo/images/${m.path} 1600w`;
	const list = (m.widths?.length ? m.widths : [m.width]).filter((w, i, a) => w <= max || i === 0 || a[i - 1] < max);
	return list.map((w) => `${env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${m.path}-${w}.webp ${w}w`).join(', ');
}
