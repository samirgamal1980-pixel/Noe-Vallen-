import { json } from '@sveltejs/kit';
import { allow, TOO_MANY } from '$lib/server/rate.js';
import { cleanRequest, readImages, createRequest, FormError } from '$lib/server/bespoke.js';
import { CODES } from '$lib/countries.js';

export async function POST(event) {
	const { request, locals } = event;
	if (!allow(event, 'bespoke', 5, 60)) return json({ message: TOO_MANY }, { status: 429 });
	let form;
	try {
		form = await request.formData();
	} catch {
		return json({ message: 'The request was too large. Remove an image and send it again.' }, { status: 413 });
	}
	let d;
	try {
		d = JSON.parse(String(form.get('data') || ''));
	} catch {
		d = null;
	}
	if (d?.website) return json({ ref: 'NV-0000' }, { status: 201 }); // the hidden field was filled in: a bot
	try {
		const clean = cleanRequest(d, CODES);
		const images = await readImages(form.getAll('images').filter((f) => typeof f === 'object' && f.size > 0));
		const r = await createRequest(clean, images, await locals.user());
		return json({ ref: r.ref }, { status: 201, headers: { 'cache-control': 'no-store' } });
	} catch (e) {
		if (e instanceof FormError) return json({ message: e.message, field: e.field }, { status: 422 });
		console.error('[bespoke]', e);
		return json({ message: 'Something went wrong on our side. Try again in a moment.' }, { status: 500 });
	}
}
