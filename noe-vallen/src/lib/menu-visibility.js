export function restoreMenuItem(item, includeNested = false) {
	return {
		...item,
		enabled: true,
		...(includeNested ? { items: (item.items || []).map((child) => restoreMenuItem(child, true)) } : {})
	};
}
