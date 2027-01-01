import assert from 'node:assert/strict';
import test from 'node:test';
import { canAccessAdminPath, isAdminRole } from './admin-permissions.js';

test('each role is limited to its assigned admin areas', () => {
	assert.equal(isAdminRole('customer'), false);
	assert.equal(canAccessAdminPath('support_agent', '/admin/orders'), true);
	assert.equal(canAccessAdminPath('support_agent', '/admin/search'), true);
	assert.equal(canAccessAdminPath('marketing_manager', '/admin/search'), true);
	assert.equal(canAccessAdminPath('support_agent', '/admin/products'), false);
	assert.equal(canAccessAdminPath('store_manager', '/admin/products/123'), true);
	assert.equal(canAccessAdminPath('store_manager', '/admin/letters'), false);
	assert.equal(canAccessAdminPath('marketing_manager', '/admin/visitors'), true);
	assert.equal(canAccessAdminPath('marketing_manager', '/admin/orders'), false);
	assert.equal(canAccessAdminPath('super_admin', '/admin/messages'), true);
	assert.equal(canAccessAdminPath('super_admin', '/admin/finance'), false);
	assert.equal(canAccessAdminPath('super_admin', '/admin/integrations'), false);
	assert.equal(canAccessAdminPath('super_admin', '/admin/discounts'), false);
	assert.equal(canAccessAdminPath('support_agent', '/admin/customers'), true);
	assert.equal(canAccessAdminPath('marketing_manager', '/admin/customers'), false);
});

test('owner access is complete and route matching does not accept near-matches', () => {
	assert.equal(canAccessAdminPath('owner', '/admin/finance'), true);
	assert.equal(canAccessAdminPath('owner', '/admin/not-yet-defined'), true);
	assert.equal(canAccessAdminPath('super_admin', '/admin/orders-other'), false);
	assert.equal(canAccessAdminPath('customer', '/admin'), false);
	assert.equal(canAccessAdminPath('staff', '/admin/products'), true);
});
