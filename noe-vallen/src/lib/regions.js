import { countryCurrency } from './currency.js';

export const INTERNATIONAL_REGION = 'international';

export const REGION_GROUPS = [
	{ en: 'Americas', ar: 'الأمريكيتان', countries: ['US', 'BR', 'CA', 'MX'] },
	{ en: 'Europe', ar: 'أوروبا', countries: ['BE', 'DK', 'DE', 'ES', 'FI', 'FR', 'IE', 'IT', 'LU', 'NL', 'AT', 'PL', 'CH', 'SE', 'GB'] },
	{ en: 'Asia', ar: 'آسيا', countries: ['CN', 'JP', 'KR', 'HK', 'SG', 'MY', 'TW', 'TH', 'VN', 'ID', 'IN', 'PH'] },
	{ en: 'Oceania', ar: 'أوقيانوسيا', countries: ['AU', 'NZ'] },
	{ en: 'Middle East', ar: 'الشرق الأوسط', countries: ['AE', 'SA', 'KW', 'QA', 'OM', 'BH', 'JO'] }
];

const featured = new Set(REGION_GROUPS.flatMap((group) => group.countries));
const bilingual = new Set(['AE', 'SA', 'KW', 'QA', 'OM', 'BH', 'JO']);
const canadianLanguages = new Set(['CA']);
const indonesianLanguages = new Set(['ID']);

export function regionLanguages(code) {
	if (bilingual.has(code)) return ['en', 'ar'];
	if (canadianLanguages.has(code)) return ['en', 'fr'];
	if (indonesianLanguages.has(code)) return ['en', 'id'];
	return ['en'];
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
