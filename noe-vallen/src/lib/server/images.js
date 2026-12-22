// Photographs: resized with sharp into WebP in several widths and stored in the public
// "media" bucket of Supabase Storage, with one row in the media table.
import sharp from 'sharp';
import crypto from 'node:crypto';
import { sql } from './db.js';
import { storage } from './supabase.js';
import { WIDTHS } from '$lib/img.js';
import { slugify } from '$lib/util.js';

export const MAX_UPLOAD = 20 * 1024 * 1024;

/** Store one image. buffer: the file's bytes. Returns the media row. */
export async function saveImage(buffer, { name = 'image', alt = '', folder = 'library', demo = false } = {}) {
	const img = sharp(buffer, { failOn: 'error' }).rotate();
	const meta = await img.metadata();
	if (!meta.width || !meta.height) throw new Error('This file is not an image we can read.');
	const w0 = meta.autoOrient?.width || meta.width;
	const h0 = meta.autoOrient?.height || meta.height;
	const base = `${folder}/${slugify(name.replace(/\.\w+$/, '')) || 'image'}-${crypto.randomBytes(4).toString('hex')}`;
	const widths = WIDTHS.filter((w) => w < w0);
	widths.push(Math.min(w0, WIDTHS[WIDTHS.length - 1]));
	const done = [];
	for (const w of [...new Set(widths)].sort((a, b) => a - b)) {
		const out = await sharp(buffer).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
		const { error } = await storage('media').upload(`${base}-${w}.webp`, out, { contentType: 'image/webp', cacheControl: '31536000', upsert: true });
		if (error) {
			await storage('media').remove(done.map((d) => `${base}-${d}.webp`));
			throw new Error('The image could not be stored: ' + error.message);
		}
		done.push(w);
	}
	const h = Math.round((h0 * Math.min(w0, done[done.length - 1])) / w0);
	const [row] = await sql`insert into media (path, width, height, widths, alt, name, is_demo)
		values (${base}, ${done[done.length - 1]}, ${h}, ${done}, ${alt}, ${name}, ${demo}) returning id, path, width, height, widths, alt`;
	return row;
}

/** Remove an image's files and its row. */
export async function deleteImage(id) {
	const [m] = await sql`delete from media where id = ${id} returning path, widths`;
	if (m) await storage('media').remove(m.widths.map((w) => `${m.path}-${w}.webp`));
}

/** The file's real type from its first bytes (never trust the name or the browser). */
export function sniff(buf) {
	const b = buf.subarray(0, 16);
	if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
	if (b.toString('latin1', 0, 4) === '\x89PNG') return 'image/png';
	if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
	if (b.toString('latin1', 4, 8) === 'ftyp') {
		const brand = b.toString('latin1', 8, 12);
		if (brand === 'avif') return 'image/avif';
		if (/^(heic|heix|mif1|msf1)/.test(brand)) return 'image/heic';
	}
	return null;
}
