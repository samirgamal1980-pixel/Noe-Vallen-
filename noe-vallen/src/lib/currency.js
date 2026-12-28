import { COUNTRIES } from './countries.js';

const COUNTRY_CURRENCY_CODES = {
	AF:'AFN',AL:'ALL',DZ:'DZD',AS:'USD',AD:'EUR',AO:'AOA',AI:'XCD',AG:'XCD',AR:'ARS',AM:'AMD',
	AW:'AWG',AU:'AUD',AT:'EUR',AZ:'AZN',BS:'BSD',BH:'BHD',BD:'BDT',BB:'BBD',BY:'BYN',BE:'EUR',
	BZ:'BZD',BJ:'XOF',BM:'BMD',BT:'BTN',BO:'BOB',BQ:'USD',BA:'BAM',BW:'BWP',BR:'BRL',IO:'USD',
	VG:'USD',BN:'BND',BG:'EUR',BF:'XOF',BI:'BIF',CV:'CVE',KH:'KHR',CM:'XAF',CA:'CAD',KY:'KYD',
	CF:'XAF',TD:'XAF',CL:'CLP',CN:'CNY',CX:'AUD',CC:'AUD',CO:'COP',KM:'KMF',CG:'XAF',CD:'CDF',
	CK:'NZD',CR:'CRC',CI:'XOF',HR:'EUR',CU:'CUP',CW:'XCG',CY:'EUR',CZ:'CZK',DK:'DKK',DJ:'DJF',
	DM:'XCD',DO:'DOP',EC:'USD',EG:'EGP',SV:'USD',GQ:'XAF',ER:'ERN',EE:'EUR',SZ:'SZL',ET:'ETB',
	FK:'FKP',FO:'DKK',FJ:'FJD',FI:'EUR',FR:'EUR',GF:'EUR',PF:'XPF',GA:'XAF',GM:'GMD',GE:'GEL',
	DE:'EUR',GH:'GHS',GI:'GIP',GR:'EUR',GL:'DKK',GD:'XCD',GP:'EUR',GU:'USD',GT:'GTQ',GG:'GBP',
	GN:'GNF',GW:'XOF',GY:'GYD',HT:'HTG',HN:'HNL',HK:'HKD',HU:'HUF',IS:'ISK',IN:'INR',ID:'IDR',
	IR:'IRR',IQ:'IQD',IE:'EUR',IM:'GBP',IL:'ILS',IT:'EUR',JM:'JMD',JP:'JPY',JE:'GBP',JO:'JOD',
	KZ:'KZT',KE:'KES',KI:'AUD',KW:'KWD',KG:'KGS',LA:'LAK',LV:'EUR',LB:'LBP',LS:'LSL',LR:'LRD',
	LY:'LYD',LI:'CHF',LT:'EUR',LU:'EUR',MO:'MOP',MG:'MGA',MW:'MWK',MY:'MYR',MV:'MVR',ML:'XOF',
	MT:'EUR',MH:'USD',MQ:'EUR',MR:'MRU',MU:'MUR',YT:'EUR',MX:'MXN',FM:'USD',MD:'MDL',MC:'EUR',
	MN:'MNT',ME:'EUR',MS:'XCD',MA:'MAD',MZ:'MZN',MM:'MMK',NA:'NAD',NR:'AUD',NP:'NPR',NL:'EUR',
	NC:'XPF',NZ:'NZD',NI:'NIO',NE:'XOF',NG:'NGN',NU:'NZD',NF:'AUD',KP:'KPW',MK:'MKD',MP:'USD',
	NO:'NOK',OM:'OMR',PK:'PKR',PW:'USD',PS:'ILS',PA:'PAB',PG:'PGK',PY:'PYG',PE:'PEN',PH:'PHP',
	PN:'NZD',PL:'PLN',PT:'EUR',PR:'USD',QA:'QAR',RE:'EUR',RO:'RON',RU:'RUB',RW:'RWF',WS:'WST',
	SM:'EUR',ST:'STN',SA:'SAR',SN:'XOF',RS:'RSD',SC:'SCR',SL:'SLE',SG:'SGD',SX:'XCG',SK:'EUR',
	SI:'EUR',SB:'SBD',SO:'SOS',ZA:'ZAR',KR:'KRW',SS:'SSP',ES:'EUR',LK:'LKR',BL:'EUR',SH:'SHP',
	KN:'XCD',LC:'XCD',MF:'EUR',PM:'EUR',VC:'XCD',SD:'SDG',SR:'SRD',SJ:'NOK',SE:'SEK',CH:'CHF',
	SY:'SYP',TW:'TWD',TJ:'TJS',TZ:'TZS',TH:'THB',TL:'USD',TG:'XOF',TK:'NZD',TO:'TOP',TT:'TTD',
	TN:'TND',TR:'TRY',TM:'TMT',TC:'USD',TV:'AUD',UM:'USD',VI:'USD',UG:'UGX',UA:'UAH',AE:'AED',
	GB:'GBP',US:'USD',UY:'UYU',UZ:'UZS',VU:'VUV',VA:'EUR',VE:'VES',VN:'VND',WF:'XPF',YE:'YER',
	ZM:'ZMW',ZW:'ZWG',AX:'EUR',BV:'NOK',GS:'GBP',TF:'EUR',EH:'MAD',HM:'AUD'
};

const EnglishCurrencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });
export const COUNTRY_CURRENCIES = COUNTRIES
	.map(([countryCode, countryName]) => {
		const code = COUNTRY_CURRENCY_CODES[countryCode];
		return code ? {
			countryCode,
			countryName,
			code,
			name: EnglishCurrencyNames.of(code) || code
		} : null;
	})
	.filter(Boolean)
	.sort((a, b) => a.countryName.localeCompare(b.countryName));

export const CURRENCIES = [...new Map(COUNTRY_CURRENCIES.map((item) => [
	item.code,
	{ code: item.code, name: item.name }
])).values()];

export function countryCurrency(countryCode) {
	return COUNTRY_CURRENCIES.find((item) => item.countryCode === countryCode);
}

const currencySymbols = new Map();
export function currencySymbol(code, language = 'en') {
	const arabic = language.toLowerCase().startsWith('ar');
	const key = `${code}:${arabic ? 'ar' : 'en'}`;
	if (!currencySymbols.has(key)) {
		const symbol = (locale) => new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
			.formatToParts(0).find((part) => part.type === 'currency').value;
		const english = symbol('en');
		currencySymbols.set(key, arabic && english === code ? symbol('ar-EG') : english);
	}
	return currencySymbols.get(key);
}

export function preferredCurrency(value, baseCurrency = 'USD') {
	return CURRENCIES.some((currency) => currency.code === value)
		? value
		: CURRENCIES.some((currency) => currency.code === baseCurrency)
			? baseCurrency
			: 'USD';
}

export function convertMinor(amount, from, to, rates = {}) {
	if (!Number.isSafeInteger(amount)) throw new RangeError('Currency amounts must be integer minor units.');
	if (from === to) return amount;
	const sourceRate = from === 'USD' ? 1 : Number(rates[from]);
	const targetRate = to === 'USD' ? 1 : Number(rates[to]);
	if (!(sourceRate > 0) || !(targetRate > 0) || !Number.isFinite(sourceRate) || !Number.isFinite(targetRate)) {
		throw new RangeError(`Exchange rates for ${from} and ${to} are unavailable.`);
	}
	return Math.round((amount * targetRate) / sourceRate);
}

export function convertedLineSubtotal(lines, from, to, rates = {}) {
	return lines.reduce((subtotal, line) => subtotal + convertMinor(line.unit, from, to, rates) * line.qty, 0);
}
