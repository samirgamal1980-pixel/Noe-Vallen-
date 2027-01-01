export function reminderBlockReason({ automatic, lastAttempt, coolingDown, pending }) {
	if (coolingDown) return 'A reminder was already sent to this customer within the last seven days.';
	if (pending) return 'A reminder for this customer is already in progress or its delivery result is unknown.';
	if (lastAttempt && (automatic || lastAttempt !== 'failed')) return 'This bag already has a reminder sent or in progress.';
	return null;
}
