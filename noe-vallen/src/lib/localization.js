import { SECTIONS } from './sections/schema.js';

const TRANSLATABLE_TYPES = new Set(['text', 'textarea', 'rich']);

export function localizedRecord(record, language, fields) {
	if (language !== 'ar' || !record) return record;
	const arabic = record.translations?.ar;
	if (!arabic || typeof arabic !== 'object') return record;

	const localized = { ...record };
	for (const field of fields) {
		const value = arabic[field];
		if (Array.isArray(record[field]) && Array.isArray(value) && value.length) {
			const items = value.filter((item) => typeof item === 'string');
			if (items.length) localized[field] = items;
		} else if (typeof value === 'string' && value.trim()) {
			localized[field] = value;
		} else if (record[field] && typeof record[field] === 'object' && value && typeof value === 'object' && !Array.isArray(record[field]) && !Array.isArray(value)) {
			localized[field] = { ...record[field], ...value };
		}
	}
	return localized;
}

function textFields(definition) {
	return Object.entries(definition || {}).filter(([, field]) => TRANSLATABLE_TYPES.has(field.type)).map(([key]) => key);
}

export function applySectionTranslations(sections, translatedSections) {
	if (!Array.isArray(translatedSections) || !translatedSections.length) return sections;
	const byId = new Map(translatedSections.filter((section) => section?.id).map((section) => [section.id, section]));

	return (sections || []).map((section) => {
		const translated = byId.get(section.id);
		const definition = SECTIONS[section.type];
		if (!translated || translated.type !== section.type || !definition) return section;

		const settings = { ...section.settings };
		for (const key of textFields(definition.fields)) {
			const value = translated.settings?.[key];
			if (typeof value === 'string' && value.trim()) settings[key] = value;
		}

		const items = (section.items || []).map((item, index) => {
			const translatedItem = translated.items?.[index];
			const fields = textFields(definition.item?.fields);
			if (!translatedItem) return item;
			const localized = { ...item };
			for (const key of fields) {
				const value = translatedItem[key];
				if (typeof value === 'string' && value.trim()) localized[key] = value;
			}
			return localized;
		});

		return { ...section, settings, items };
	});
}

export function sectionTranslationEditorValues(sections, translatedSections) {
	const byId = new Map((translatedSections || []).filter((section) => section?.id).map((section) => [section.id, section]));
	return (sections || []).map((section) => {
		const saved = byId.get(section.id);
		const definition = SECTIONS[section.type];
		if (!definition) return section;
		const settings = { ...section.settings };
		for (const key of textFields(definition.fields)) settings[key] = String(saved?.settings?.[key] || '');
		const items = (section.items || []).map((item, index) => {
			const savedItem = saved?.items?.[index];
			const localized = { ...item };
			for (const key of textFields(definition.item?.fields)) localized[key] = String(savedItem?.[key] || '');
			return localized;
		});
		return { ...section, settings, items };
	});
}

export function sectionTranslationValues(sections, translatedSections) {
	const byId = new Map((translatedSections || []).filter((section) => section?.id).map((section) => [section.id, section]));
	return (sections || []).flatMap((section) => {
		const translated = byId.get(section.id);
		const definition = SECTIONS[section.type];
		if (!translated || translated.type !== section.type || !definition) return [];

		const settings = Object.fromEntries(textFields(definition.fields).map((key) => [key, String(translated.settings?.[key] || '').slice(0, 200000)]));
		const items = (section.items || []).map((_, index) => {
			const translatedItem = translated.items?.[index];
			return Object.fromEntries(textFields(definition.item?.fields).map((key) => [key, String(translatedItem?.[key] || '').slice(0, 200000)]));
		});
		return [{ id: section.id, type: section.type, settings, items }];
	});
}

