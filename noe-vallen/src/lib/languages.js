export const LANGUAGES = [
	{ code: 'en', name: 'English' },
	{ code: 'ar', name: 'العربية (Arabic)' }
];

export function preferredLanguage(value) {
	return LANGUAGES.some(({ code }) => code === value) ? value : 'en';
}
