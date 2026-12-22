import { json } from '@sveltejs/kit';
import { saveImage, MAX_UPLOAD, sniff } from '$lib/server/images.js';

/** POST multipart: file, alt, folder → the stored image */
export async function POST({ request }) {
	const f = await request.formData();
	const file = f.get('file');
	if (!file || typeof file !== 'object' || !file.size) return json({ message: 'Choose an image file.' }, { status: 422 });
	if (file.size > MAX_UPLOAD) return json({ message: 'The image is larger than 20 MB.' }, { status: 413 });
	const buf = Buffer.from(await file.arrayBuffer());
	if (!sniff(buf)) return json({ message: 'Use a JPG, PNG, WebP, AVIF or HEIC image.' }, { status: 422 });
	try {
		const folder = /^[a-z]+$/.test(String(f.get('folder') || '')) ? String(f.get('folder')) : 'library';
		const m = await saveImage(buf, { name: file.name, alt: String(f.get('alt') || '').slice(0, 300), folder });
		return json(m, { status: 201 });
	} catch (e) {
		return json({ message: e.message }, { status: 500 });
	}
}
