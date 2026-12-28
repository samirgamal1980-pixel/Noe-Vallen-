import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, preferredLanguage } from './languages.js';
import { hasArabicTranslation, translateArabic } from './translations/ar.js';

test('language preference defaults to English and rejects unsupported values', () => {
	assert.equal(preferredLanguage(null), 'en');
	assert.equal(preferredLanguage('ar'), 'ar');
	assert.equal(preferredLanguage('xx'), 'en');
});

test('manual language choices include English and Arabic only', () => {
	assert.deepEqual(LANGUAGES.map(({ code }) => code), ['en', 'ar']);
	assert.ok(LANGUAGES.some(({ code }) => code === 'en'));
	assert.ok(LANGUAGES.some(({ code }) => code === 'ar'));
});

test('Arabic pack translates interface text and leaves unknown copy unchanged', () => {
	assert.equal(translateArabic('  Shopping bag  '), 'حقيبة التسوق');
	assert.equal(hasArabicTranslation('Account'), true);
	assert.equal(translateArabic('Enter your order number and the email address you used at checkout.'), 'أدخلي رقم الطلب والبريد الإلكتروني الذي استخدمته عند إتمام الشراء.');
	assert.equal(translateArabic('Product details'), 'تفاصيل المنتج');
	assert.equal(translateArabic('Choose a new password'), 'اختاري كلمة مرور جديدة');
	assert.equal(translateArabic('Questions'), 'الأسئلة');
	assert.equal(translateArabic('Customer Care'), 'خدمة العملاء');
	assert.equal(translateArabic('An unreviewed product description'), undefined);
	assert.equal(hasArabicTranslation('An unreviewed product description'), false);
});
