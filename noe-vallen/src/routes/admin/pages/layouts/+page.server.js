import { fail } from '@sveltejs/kit';
import { sql } from '$lib/server/db.js';
import { settings } from '$lib/server/settings.js';
import { refresh } from '$lib/server/admin.js';
import { cleanSections } from '$lib/server/admin-sections.js';
import { sectionTranslationValues } from '$lib/localization.js';
import { STOREFRONT_LAYOUTS } from '$lib/storefront-layouts.js';
import { invalidBlockLink } from '$lib/sections/schema.js';
import { visibilityEnabled } from '$lib/server/storefront-visibility.js';

export async function load() {
	const [s, cats] = await Promise.all([
		settings(),
		sql`with recursive t as (select id, slug, title, parent_id, title::text as label from categories where parent_id is null
			union all select c.id, c.slug, c.title, c.parent_id, t.label || ' › ' || c.title from categories c join t on c.parent_id = t.id) select slug, label from t order by label`
	]);
	return { layouts: s.storefront, cats, visibilityEnabled: visibilityEnabled() };
}

export const actions = {
	save: async ({ request }) => {
		const form = await request.formData();
		const key = String(form.get('layout') || '');
		if (!Object.hasOwn(STOREFRONT_LAYOUTS, key)) return fail(422, { message: 'Choose a valid shop layout.' });
		const definition = STOREFRONT_LAYOUTS[key];
		let submitted;
		try {
			submitted = JSON.parse(String(form.get('slots') || '{}'));
			if (!submitted || typeof submitted !== 'object' || Array.isArray(submitted)) throw new Error('Invalid slots');
		} catch {
			return fail(422, { message: 'The layout could not be read. Reload the page and try again.' });
		}
		const slots = {};
		for (const { id, optional } of definition.slots) {
			const input = submitted[id] || {};
			const sections = cleanSections(input.sections).slice(0, 40);
			const translations = cleanSections(input.ar_sections).slice(0, 40);
			if (invalidBlockLink(sections)) return fail(422, { message: 'A custom block has an invalid button link. Use a site path, web address, email, telephone link or # anchor.' });
			slots[id] = {
				enabled: !optional || input.enabled !== false,
				sections,
				ar_sections: sectionTranslationValues(sections, translations)
			};
		}
		await sql`insert into settings (key, value, updated_at) values ('storefront', ${sql.json({ [key]: slots })}, now())
			on conflict (key) do update set value = settings.value || excluded.value, updated_at = now()`;
		refresh();
		return { saved: key };
	}
};
