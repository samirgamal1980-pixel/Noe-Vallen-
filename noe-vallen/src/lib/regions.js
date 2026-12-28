import { countryCurrency } from './currency.js';

export const INTERNATIONAL_REGION = 'international';

export const REGION_GROUPS = [
	{ en: 'Middle East & Africa', ar: 'الشرق الأوسط وأفريقيا', countries: ['EG', 'AE', 'SA', 'KW', 'QA', 'BH', 'JO', 'MA', 'ZA'] },
	{ en: 'Europe', ar: 'أوروبا', countries: ['GB', 'FR', 'DE', 'IT', 'ES', 'NL', 'CH', 'SE'] },
	{ en: 'The Americas', ar: 'الأمريكيتان', countries: ['US', 'CA', 'MX', 'BR'] },
	{ en: 'Asia & Pacific', ar: 'آسيا والمحيط الهادئ', countries: ['CN', 'JP', 'KR', 'IN', 'SG', 'AU', 'NZ'] }
];

const featured = new Set(REGION_GROUPS.flatMap((group) => group.countries));
const bilingual = new Set(['EG', 'AE', 'SA', 'KW', 'QA', 'BH', 'JO', 'MA']);

export function regionLanguages(code) {
	return bilingual.has(code) ? ['en', 'ar'] : ['en'];
}

export function regionChoice(code, language = 'en') {
	if (code === INTERNATIONAL_REGION) {
		return { countryCode: INTERNATIONAL_REGION, code: 'USD', language: 'en' };
	}
	const region = countryCurrency(code);
	if (!region) return undefined;
	if (!featured.has(code)) return { countryCode: INTERNATIONAL_REGION, code: 'USD', language: 'en' };
	if (!regionLanguages(code).includes(language)) return undefined;
	return { countryCode: code, code: region.code, language };
}
