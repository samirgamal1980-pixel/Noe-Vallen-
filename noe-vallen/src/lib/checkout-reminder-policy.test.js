import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { reminderBlockReason } from './checkout-reminder-policy.js';

test('allows an eligible first reminder and blocks repeats and pending deliveries', () => {
	assert.equal(reminderBlockReason({ automatic: true }), null);
	assert.ok(reminderBlockReason({ automatic: true, lastAttempt: 'sent' }));
	assert.ok(reminderBlockReason({ automatic: false, lastAttempt: 'sent' }));
	assert.ok(reminderBlockReason({ automatic: false, pending: true }));
	assert.ok(reminderBlockReason({ automatic: false, coolingDown: true }));
});

test('failed reminders can only be retried manually after the cooldown', () => {
	assert.ok(reminderBlockReason({ automatic: true, lastAttempt: 'failed' }));
	assert.equal(reminderBlockReason({ automatic: false, lastAttempt: 'failed' }), null);
	assert.ok(reminderBlockReason({ automatic: false, lastAttempt: 'failed', coolingDown: true }));
});
