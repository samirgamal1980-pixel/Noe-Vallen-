import { error } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { prepare } from '$lib/server/sections.js';
import { demoPreview, previewJournalPost } from '$lib/server/demo-preview.js';
import { canAccessAdminPath } from '$lib/admin-permissions.js';

export async function load({ params, locals }) {
	if (demoPreview()) {
		const post = previewJournalPost(params.slug);
		if (post) return post;
		error(404, 'Story not found');
	}
	const user = await locals.user();
	const staff = user && canAccessAdminPath(user.role, '/admin/journal');
	const [p] = await sql`select p.*, m.path, m.width, m.height, m.widths, m.alt from posts p left join media m on m.id = p.cover_id
		where p.slug = ${params.slug} and ((p.status = 'published' and p.published_at <= now()) or ${!!staff})`;
	if (!p) error(404, 'Story not found');
	const [prev] = await sql`select slug, title from posts where status = 'published' and published_at < ${p.published_at} order by published_at desc limit 1`;
	const [next] = await sql`select slug, title from posts where status = 'published' and published_at > ${p.published_at} and published_at <= now() order by published_at limit 1`;
	const { sections } = await prepare([{ type: 'journal-feature', settings: { heading: 'More from the journal', cta: 'All stories', limit: 2 } }], { postId: p.id });
	return {
		post: { title: p.title, excerpt: p.excerpt, body: p.body, date: p.published_at, cover: p.path ? { id: p.cover_id, path: p.path, width: p.width, height: p.height, widths: p.widths, alt: p.alt } : null, status: p.status },
		prev,
		next,
		sections,
		seo: { title: p.title, description: p.excerpt }
	};
}
