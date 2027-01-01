import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { env } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';
import { sql } from './db.js';
import { readBag } from './bag.js';
import { abs, button, send, teamAddress } from './mail.js';
import { paras } from '$lib/util.js';
import { reminderBlockReason } from '$lib/checkout-reminder-policy.js';

const COOKIE = 'nv_checkout_reminder_bag';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const remindersEnabled = () => env.CHECKOUT_REMINDERS_ENABLED === 'true';
export async function reminderStorageAvailable(client = sql) {
	if (remindersEnabled()) return true;
	const [row] = await client`select to_regclass('public.checkout_reminder_preferences') is not null as available`;
	return !!row?.available;
}
export const reminderBagId = (cookies) => {
	const id = cookies.get(COOKIE);
	return UUID.test(id || '') ? id : null;
};

export function reminderMailProblem() {
	if (!env.SMTP_HOST) return 'Email is not configured on this server.';
	try {
		const url = new URL(publicEnv.PUBLIC_SITE_URL);
		if (url.protocol === 'https:' && !isIP(url.hostname.replace(/^\[|\]$/g, '')) && url.hostname !== 'localhost' && !url.hostname.endsWith('.localhost') && !url.hostname.endsWith('.local')) return null;
	} catch {
		// The message below covers missing or invalid public URLs.
	}
	return 'Configure a public HTTPS site URL before sending reminders.';
}

export async function reminderPreference(user) {
	if (!await reminderStorageAvailable()) return false;
	const [row] = await sql`select enabled, lower(email) = lower(${user.email}) as email_matches
		from checkout_reminder_preferences where user_id = ${user.id}`;
	return !!row?.enabled && (!remindersEnabled() || row.email_matches);
}

function setBagCookie(cookies, url, id) {
	cookies.set(COOKIE, id, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 30 * 24 * 60 * 60 });
}

async function clearOtherAccountBag(user, cookies) {
	const id = reminderBagId(cookies);
	if (id) await sql`delete from checkout_reminder_bags where id = ${id}::uuid and user_id <> ${user.id}`;
}

async function syncBag(tx, user, cookies, url) {
	const oldId = reminderBagId(cookies);
	const lines = readBag(cookies);
	if (!lines.length) {
		if (oldId) await tx`delete from checkout_reminder_bags where id = ${oldId}::uuid and user_id = ${user.id}`;
		cookies.delete(COOKIE, { path: '/' });
		return;
	}
	const [existing] = oldId ? await tx`select id from checkout_reminder_bags where id = ${oldId}::uuid and user_id = ${user.id}` : [];
	const id = existing?.id || randomUUID();
	await tx`insert into checkout_reminder_bags (id, user_id)
		values (${id}::uuid, ${user.id})
		on conflict (id) do update set revision = checkout_reminder_bags.revision + 1,
			updated_at = now(), expires_at = now() + interval '30 days'`;
	setBagCookie(cookies, url, id);
}

export async function updateReminderPreference(user, enabled, cookies, url) {
	await clearOtherAccountBag(user, cookies);
	await sql.begin(async (tx) => {
		const [previous] = await tx`select enabled, email from checkout_reminder_preferences where user_id = ${user.id} for update`;
		const isNewConsent = enabled && (!previous?.enabled || previous.email.toLowerCase() !== user.email.toLowerCase());
		await tx`insert into checkout_reminder_preferences (user_id, email, enabled, consented_at)
			values (${user.id}, ${user.email}, ${enabled}, ${enabled ? new Date() : null})
			on conflict (user_id) do update set email = excluded.email, enabled = excluded.enabled, updated_at = now(),
				consented_at = case when ${isNewConsent} then now() else checkout_reminder_preferences.consented_at end,
				unsubscribe_token = case when ${isNewConsent} then gen_random_uuid() else checkout_reminder_preferences.unsubscribe_token end`;
		if (!enabled || isNewConsent) await tx`delete from checkout_reminder_bags where user_id = ${user.id}`;
		if (enabled && isNewConsent) await syncBag(tx, user, cookies, url);
		if (!enabled) cookies.delete(COOKIE, { path: '/' });
	});
}

export async function recordReminderBag(user, cookies, url) {
	if (!remindersEnabled()) {
		const id = reminderBagId(cookies);
		if (user?.id || id) await sql.begin((tx) => clearReminderBagsForOrder(tx, user?.id || null, id));
		if (id) cookies.delete(COOKIE, { path: '/' });
		return;
	}
	if (!user?.id || !user.email) {
		const id = reminderBagId(cookies);
		if (id) {
			await sql`delete from checkout_reminder_bags where id = ${id}::uuid`;
			cookies.delete(COOKIE, { path: '/' });
		}
		return;
	}
	await clearOtherAccountBag(user, cookies);
	await sql.begin(async (tx) => {
		const [preference] = await tx`select enabled, email from checkout_reminder_preferences where user_id = ${user.id} for update`;
		if (!preference?.enabled || preference.email.toLowerCase() !== user.email.toLowerCase()) {
			const id = reminderBagId(cookies);
			if (id) await tx`delete from checkout_reminder_bags where id = ${id}::uuid and user_id = ${user.id}`;
			cookies.delete(COOKIE, { path: '/' });
			return;
		}
		await syncBag(tx, user, cookies, url);
	});
}

export async function clearReminderBagsForOrder(tx, userId, bagId) {
	if (!userId && !bagId) return;
	if (!await reminderStorageAvailable(tx)) return;
	const [browserBag] = bagId ? await tx`select user_id from checkout_reminder_bags where id = ${bagId}::uuid` : [];
	const ids = [...new Set([userId, browserBag?.user_id].filter(Boolean))].sort();
	if (!ids.length) return;
	await tx`select user_id from checkout_reminder_preferences where user_id = any(${ids}::uuid[]) order by user_id for update`;
	if (userId) await tx`delete from checkout_reminder_bags where user_id = ${userId}::uuid`;
	if (bagId) await tx`delete from checkout_reminder_bags where id = ${bagId}::uuid`;
}

export async function unsubscribeReminder(token) {
	if (!UUID.test(token || '')) return false;
	if (!await reminderStorageAvailable()) return false;
	return sql.begin(async (tx) => {
		const [row] = await tx`update checkout_reminder_preferences set enabled = false, updated_at = now()
			where unsubscribe_token = ${token}::uuid returning user_id`;
		if (!row) return false;
		await tx`delete from checkout_reminder_bags where user_id = ${row.user_id}`;
		return true;
	});
}

export async function reminderCandidates(automatic = false) {
	if (!remindersEnabled()) return [];
	return sql`with latest as (
			select distinct on (user_id) id, user_id, revision, updated_at
			from checkout_reminder_bags where expires_at > now()
			order by user_id, updated_at desc, id desc
		)
		select b.id, b.updated_at, p.email, p.full_name,
			a.status as last_attempt,
			exists (select 1 from checkout_reminder_attempts pending join checkout_reminder_bags other on other.id = pending.bag_id
				where other.user_id = b.user_id and pending.status = 'pending') as pending_reminder,
			(coalesce(pref.last_sent_at > now() - interval '7 days', false)) as cooling_down
		from latest b join checkout_reminder_preferences pref on pref.user_id = b.user_id
		join profiles p on p.id = b.user_id
		left join lateral (
			select status from checkout_reminder_attempts where bag_id = b.id and revision = b.revision
			order by created_at desc, id desc limit 1
		) a on true
		where pref.enabled and lower(pref.email) = lower(p.email) and p.email <> ''
			and b.updated_at <= now() - interval '24 hours'
			and a.status is distinct from 'sent'
			and (not ${automatic} or (a.status is null
				and (pref.last_sent_at is null or pref.last_sent_at <= now() - interval '7 days')
				and not exists (select 1 from checkout_reminder_attempts pending join checkout_reminder_bags other on other.id = pending.bag_id
					where other.user_id = b.user_id and pending.status = 'pending')))
		order by cooling_down, pending_reminder, b.updated_at limit 100`;
}

export class ReminderError extends Error {}

export async function sendCheckoutReminder(bagId, actor, automatic = false) {
	if (!remindersEnabled()) throw new ReminderError('Checkout reminders are not enabled.');
	if (!UUID.test(bagId || '')) throw new ReminderError('Choose a valid inactive bag.');
	const problem = reminderMailProblem();
	if (problem) throw new ReminderError(problem);
	const claim = await sql.begin(async (tx) => {
		const [bag] = await tx`select user_id from checkout_reminder_bags where id = ${bagId}::uuid`;
		if (!bag) throw new ReminderError('This bag is no longer available.');
		const [pref] = await tx`select * from checkout_reminder_preferences where user_id = ${bag.user_id} for update`;
		const [current] = await tx`select b.*, p.email as current_email from checkout_reminder_bags b
			join profiles p on p.id = b.user_id
			where b.id = ${bagId}::uuid and b.expires_at > now() and b.updated_at <= now() - interval '24 hours'
				and not exists (select 1 from checkout_reminder_bags newer where newer.user_id = b.user_id
					and newer.expires_at > now() and (newer.updated_at, newer.id) > (b.updated_at, b.id))
			for update of b`;
		if (!pref?.enabled || !current || pref.email.toLowerCase() !== current.current_email.toLowerCase()) throw new ReminderError('This customer is no longer eligible for a reminder.');
		const [recent] = await tx`select (last_sent_at > now() - interval '7 days') as cooling_down from checkout_reminder_preferences where user_id = ${bag.user_id}`;
		const [previous] = await tx`select status from checkout_reminder_attempts where bag_id = ${bagId}::uuid and revision = ${current.revision} order by created_at desc, id desc limit 1`;
		const [pending] = await tx`select a.id from checkout_reminder_attempts a join checkout_reminder_bags b on b.id = a.bag_id
			where b.user_id = ${bag.user_id} and a.status = 'pending' limit 1`;
		const blocked = reminderBlockReason({ automatic, lastAttempt: previous?.status, coolingDown: recent?.cooling_down, pending: !!pending });
		if (blocked) throw new ReminderError(blocked);
		const [attempt] = await tx`insert into checkout_reminder_attempts (bag_id, revision, status, actor)
			values (${bagId}::uuid, ${current.revision}, 'pending', ${actor}) returning id`;
		return { id: attempt.id, userId: bag.user_id, revision: current.revision };
	});
	try {
		return await sql.begin(async (tx) => {
			const [pref] = await tx`select * from checkout_reminder_preferences where user_id = ${claim.userId} for update`;
			const [bag] = await tx`select b.id, p.email from checkout_reminder_bags b join profiles p on p.id = b.user_id
				where b.id = ${bagId}::uuid and b.revision = ${claim.revision}
					and b.expires_at > now() and b.updated_at <= now() - interval '24 hours'
					and not exists (select 1 from checkout_reminder_bags newer where newer.user_id = b.user_id
						and newer.expires_at > now() and (newer.updated_at, newer.id) > (b.updated_at, b.id))
				for update of b`;
			if (!pref?.enabled || !bag || pref.email.toLowerCase() !== bag.email.toLowerCase()) {
				await tx`update checkout_reminder_attempts set status = 'cancelled', finished_at = now() where id = ${claim.id}`;
				return 'cancelled';
			}
			const state = await send({
				to: bag.email,
				subject: 'Need help with your bag?',
				heading: 'Your bag is waiting',
				body: paras('You left something in your bag. If you need help checking out, reply to this email or contact our team.') +
					button(abs('/bag'), 'Return to your bag') +
					paras('Your bag is stored in the browser you used when shopping.') +
					button(abs('/contact'), 'Contact our team') +
					button(abs(`/checkout-reminders/unsubscribe?token=${pref.unsubscribe_token}`), 'Unsubscribe from reminders'),
				foot: 'You opted in to checkout reminder emails in your account.',
				replyTo: await teamAddress()
			});
			const status = state === 'sent' ? 'sent' : 'failed';
			await tx`update checkout_reminder_attempts set status = ${status}, finished_at = now() where id = ${claim.id}`;
			if (status === 'sent') await tx`update checkout_reminder_preferences set last_sent_at = now() where user_id = ${claim.userId}`;
			return status;
		});
	} catch (error) {
		console.error('[checkout reminder]', error);
		throw new ReminderError('The delivery result is unknown. Check the email provider before retrying.');
	}
}

export async function sendAutomaticReminders() {
	if (!remindersEnabled()) return;
	const problem = reminderMailProblem();
	if (problem) {
		console.warn('[checkout reminders]', problem);
		return;
	}
	const candidates = await reminderCandidates(true);
	for (const candidate of candidates) {
		if (reminderBlockReason({ automatic: true, lastAttempt: candidate.last_attempt, coolingDown: candidate.cooling_down, pending: candidate.pending_reminder })) continue;
		try {
			await sendCheckoutReminder(candidate.id, 'automatic', true);
		} catch (error) {
			if (!(error instanceof ReminderError)) throw error;
			console.warn('[checkout reminder]', error.message);
		}
	}
}
