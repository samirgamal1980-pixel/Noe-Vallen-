// Reference images are private: only signed-in team members reach this (see hooks.server.js).
import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { storage } from '$lib/server/supabase.js';

export async function GET({ params }) {
	const [im] = await sql`select path, mime, name from bespoke_images where id = ${params.id}`.catch(() => []);
	if (!im) error(404, 'Not found');
	const { data, error: e } = await storage('bespoke').download(im.path);
	if (e || !data) error(404, 'Not found');
	return new Response(data, {
		headers: { 'content-type': im.mime, 'cache-control': 'private, no-store', 'content-disposition': `inline; filename="${im.name.replace(/"/g, '')}"`, 'x-content-type-options': 'nosniff' }
	});
}
