export const STAFF_ROLES = ['super_admin', 'store_manager', 'marketing_manager', 'support_agent'];

export const ROLE_LABELS = {
	owner: 'Owner',
	super_admin: 'Super Admin',
	store_manager: 'Store Manager',
	marketing_manager: 'Marketing Manager',
	support_agent: 'Support Agent',
	staff: 'Store Manager'
};

const POLICIES = [
	{ path: '/admin/search', roles: STAFF_ROLES },
	{ path: '/admin/finance', roles: ['owner'] },
	{ path: '/admin/team', roles: ['owner'] },
	{ path: '/admin/settings', roles: ['owner'] },
	{ path: '/admin/demo', roles: ['owner'] },
	{ path: '/admin/discounts', roles: ['owner'] },
	{ path: '/admin/integrations', roles: ['owner'] },
	{ path: '/admin/customers', roles: ['super_admin', 'store_manager', 'support_agent'] },
	{ path: '/admin/visitors', roles: ['super_admin', 'marketing_manager'] },
	{ path: '/admin/orders', roles: ['super_admin', 'store_manager', 'support_agent'] },
	{ path: '/admin/bespoke', roles: ['super_admin', 'store_manager'] },
	{ path: '/admin/products', roles: ['super_admin', 'store_manager'] },
	{ path: '/admin/collections', roles: ['super_admin', 'store_manager'] },
	{ path: '/admin/reviews', roles: ['super_admin', 'store_manager', 'marketing_manager'] },
	{ path: '/admin/pages', roles: ['super_admin', 'marketing_manager'] },
	{ path: '/admin/journal', roles: ['super_admin', 'marketing_manager'] },
	{ path: '/admin/menus', roles: ['super_admin', 'marketing_manager'] },
	{ path: '/admin/media', roles: ['super_admin', 'marketing_manager'] },
	{ path: '/admin/letters', roles: ['super_admin', 'marketing_manager'] },
	{ path: '/admin/messages', roles: ['super_admin', 'store_manager', 'support_agent'] }
];

const canonicalRole = (role) => role === 'staff' ? 'store_manager' : role;

export function isAdminRole(role) {
	return role === 'owner' || STAFF_ROLES.includes(canonicalRole(role));
}

export function canAccessAdminPath(role, pathname) {
	const currentRole = canonicalRole(role);
	if (!isAdminRole(currentRole)) return false;
	if (currentRole === 'owner' || pathname === '/admin' || pathname === '/admin/') return true;
	const policy = POLICIES.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`));
	return !!policy && policy.roles.includes(currentRole);
}
