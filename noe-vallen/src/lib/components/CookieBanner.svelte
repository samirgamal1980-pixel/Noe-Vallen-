<script>
	import { consent, setConsent } from '$lib/state.svelte.js';
	let { text, language = 'en' } = $props();
	const all = (y) => setConsent({ analytics: y, marketing: y, preferences: y });
</script>

{#if !consent.asked}
	<div class="cookie" role="region" aria-label="Cookies">
		<p>{text}</p>
		<p>{language === 'ar' ? 'بموافقتك، نقيس الصفحات والمنتجات ومصدر الزيارة والبلد التقريبي ومحتويات السلة وخطوات الطلب. عند تفعيل التحليلات والتسويق معاً، نخزن عنوان IP لمدة تصل إلى 365 يوماً. يمكنك تغيير اختيارك في إعدادات ملفات تعريف الارتباط.' : 'With your permission, analytics measures pages, products, approximate country, traffic source, bag contents and checkout activity. If you also enable Marketing, IP addresses are stored for up to 365 days. You can change your choice in Cookie settings.'}</p>
		<div class="cookie__b">
			<button class="btn btn--line" type="button" onclick={() => all(false)}>Essential only</button>
			<button class="btn btn--line" type="button" onclick={() => all(true)}>Accept all</button>
			<a class="link" href="/cookie-settings">Choose for myself</a>
		</div>
	</div>
{/if}
