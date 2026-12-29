// Image addresses. Every image is stored in the public "media" bucket in several widths,
// as <path>-<width>.webp. A media object: { id, path, width, height, widths, alt }.
import { env } from '$env/dynamic/public';
import { campaignImage } from './image-overrides.js';

export const WIDTHS = [540, 960, 1600, 2400];

export function src(m, w) {
	m = campaignImage(m);
	if (!m?.path) return '';
	if (/^demo-[^/]+\.webp$/i.test(m.path)) return `/demo/images/${m.path}`;
	const list = m.widths?.length ? m.widths : [m.width];
	const pick = list.find((x) => x >= w) || list[list.length - 1];
	return `${env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${m.path}-${pick}.webp`;
}

/** srcset up to a maximum width. */
export function srcset(m, max = 2400) {
	m = campaignImage(m);
	if (!m?.path) return '';
	if (/^demo-[^/]+\.webp$/i.test(m.path)) return `/demo/images/${m.path} 1600w`;
	const list = (m.widths?.length ? m.widths : [m.width]).filter((w, i, a) => w <= max || i === 0 || a[i - 1] < max);
	return list.map((w) => `${env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${m.path}-${w}.webp ${w}w`).join(', ');
}
