import { SECTIONS } from '$lib/sections/schema.js';
import { cleanHtml } from './admin.js';

export function cleanSections(list) {
	return (Array.isArray(list) ? list : []).filter((s) => s && Object.hasOwn(SECTIONS, s.type)).map((s) => {
		const def = SECTIONS[s.type];
		const fix = (fields, obj) => {
			const o = {};
			for (const [k, f] of Object.entries(fields)) {
				let v = obj?.[k];
				if (f.type === 'rich') v = cleanHtml(v);
				else if (f.type === 'number') v = Number(v) || f.default || 0;
				else if (f.type === 'bool') v = !!v;
				else if (f.type === 'image') v = v?.path ? { id: v.id, path: v.path, width: v.width, height: v.height, widths: v.widths, alt: v.alt || '' } : null;
				else v = v == null ? '' : String(v).slice(0, 4000);
				o[k] = v;
			}
			return o;
		};
		const items = Array.isArray(s.items) ? s.items : [];
		return { id: String(s.id || '').slice(0, 20), type: s.type, enabled: s.enabled !== false, settings: fix(def.fields, s.settings), items: def.item ? items.slice(0, 40).map((i) => fix(def.item.fields, i)) : [] };
	});
}
