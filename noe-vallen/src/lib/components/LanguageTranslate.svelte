<script>
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { preferredLanguage } from '$lib/languages.js';
	import { translateArabic } from '$lib/translations/ar.js';

	const sourceText = new WeakMap();
	const displayedText = new WeakMap();
	const sourceAttributes = new WeakMap();
	const displayedAttributes = new WeakMap();
	let language = 'en';
	let active = false;

	function setDocumentLanguage(code) {
		document.documentElement.lang = code;
		document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
	}

	function status(message = '') {
		window.dispatchEvent(new CustomEvent('nv-translation-status', { detail: { message } }));
	}

	function translatedNodes() {
		const root = document.body;
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
			acceptNode(node) {
				const value = node.nodeValue?.trim();
				if (!value || value.length < 2) return NodeFilter.FILTER_REJECT;
				if (node.parentElement?.closest('[translate="no"],.notranslate,script,style,textarea,input,select,option,[contenteditable="true"],[aria-hidden="true"]')) {
					return NodeFilter.FILTER_REJECT;
				}
				return NodeFilter.FILTER_ACCEPT;
			}
		});
		const nodes = [];
		while (walker.nextNode()) {
			const node = walker.currentNode;
			if (!sourceText.has(node)) sourceText.set(node, node.nodeValue);
			else if (displayedText.has(node) && node.nodeValue !== displayedText.get(node)) sourceText.set(node, node.nodeValue);
			nodes.push(node);
		}
		return nodes;
	}

	function translatedAttributes() {
		const root = document.body;
		const elements = [...root.querySelectorAll('[aria-label],[title],[placeholder]')].filter(
			(element) => !element.closest('[translate="no"],.notranslate')
		);
		for (const element of elements) {
			if (!sourceAttributes.has(element)) sourceAttributes.set(element, new Map());
			if (!displayedAttributes.has(element)) displayedAttributes.set(element, new Map());
			const originals = sourceAttributes.get(element);
			const displayed = displayedAttributes.get(element);
			for (const attribute of ['aria-label', 'title', 'placeholder']) {
				if (element.hasAttribute(attribute)) {
					const current = element.getAttribute(attribute);
					if (!originals.has(attribute) || (displayed.has(attribute) && current !== displayed.get(attribute))) {
						originals.set(attribute, current);
					}
				}
			}
		}
		return elements;
	}

	function applyLanguage() {
		const nodes = translatedNodes();
		const elements = translatedAttributes();
		if (language === 'en') {
			for (const node of nodes) {
				node.nodeValue = sourceText.get(node);
				displayedText.set(node, node.nodeValue);
			}
			for (const element of elements) {
				for (const [attribute, original] of sourceAttributes.get(element)) {
					element.setAttribute(attribute, original);
					displayedAttributes.get(element).set(attribute, original);
				}
			}
			setDocumentLanguage('en');
			status('');
			return;
		}

		setDocumentLanguage('ar');
		for (const node of nodes) {
			const original = sourceText.get(node);
			const translation = translateArabic(original);
			if (translation) node.nodeValue = original.replace(original.trim(), translation);
			displayedText.set(node, node.nodeValue);
		}
		for (const element of elements) {
			for (const [attribute, original] of sourceAttributes.get(element)) {
				const translation = translateArabic(original);
				if (translation) element.setAttribute(attribute, translation);
				displayedAttributes.get(element).set(attribute, element.getAttribute(attribute));
			}
		}
		status('الترجمة العربية اليدوية متاحة لعبارات الواجهة؛ وقد يبقى محتوى المنتجات والقصص بالإنجليزية.');
	}

	afterNavigate(() => {
		if (active) requestAnimationFrame(applyLanguage);
	});

	onMount(() => {
		active = true;
		const match = document.cookie.split('; ').find((part) => part.startsWith('nv_language='));
		language = preferredLanguage(match?.split('=')[1]);
		applyLanguage();

		const onLanguageChange = (event) => {
			language = preferredLanguage(event.detail);
			applyLanguage();
		};
		window.addEventListener('nv-language-change', onLanguageChange);
		return () => {
			active = false;
			window.removeEventListener('nv-language-change', onLanguageChange);
		};
	});
</script>
