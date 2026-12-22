// Email through your mailbox's SMTP server (Hostinger Mail, or any other). Without SMTP_HOST
// the message is written to the server log instead, so nothing is lost while you set up.
import nodemailer from 'nodemailer';
import fs from 'node:fs';
import { env } from '$env/dynamic/private';
import { env as pub } from '$env/dynamic/public';
import { settings } from './settings.js';
import { esc } from '$lib/util.js';

let transport;
function tx() {
	if (!env.SMTP_HOST) return null;
	transport ||= nodemailer.createTransport({
		host: env.SMTP_HOST,
		port: Number(env.SMTP_PORT || 465),
		secure: String(env.SMTP_SECURE ?? 'true') !== 'false',
		auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined
	});
	return transport;
}

export const site = () => (pub.PUBLIC_SITE_URL || 'http://localhost:5173').replace(/\/+$/, '');
export const abs = (path) => site() + path;

/** The address the team's notifications go to. */
export async function teamAddress(kind = 'team') {
	const s = await settings();
	const pick = kind === 'contact' ? s.bespoke.contactEmail || s.bespoke.teamEmail : s.bespoke.teamEmail;
	return pick || s.site.store.email || (env.MAIL_FROM || '').replace(/^.*<|>.*$/g, '') || env.SMTP_USER || '';
}

/** Wrap a message in the shop's email layout. body is HTML; everything else is plain text. */
export async function layout(heading, body, foot = '') {
	const s = await settings();
	const c = s.site.colours;
	const st = s.site.store;
	const addr = [st.name || s.site.wordmark, st.address].filter(Boolean).join(' · ');
	return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(heading)}</title></head>
<body style="margin:0;background:${c.ivory};color:${c.ink};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.ivory}"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 0 28px;font-family:Didot,'Bodoni 72','Times New Roman',serif;font-size:26px;letter-spacing:.18em;text-align:center">${esc(s.site.wordmark)}</td></tr>
<tr><td style="background:${c.white};padding:40px 36px">
<h1 style="margin:0 0 22px;font-family:Didot,'Bodoni 72','Times New Roman',serif;font-weight:300;font-size:30px;line-height:1.15">${esc(heading)}</h1>
<div style="font-size:16px;line-height:1.6">${body}</div>${foot ? `<p style="margin-top:28px;font-size:13px;color:${c.taupe_text}">${esc(foot)}</p>` : ''}
</td></tr>
<tr><td style="padding:22px 8px;font-size:12px;color:${c.taupe_text};text-align:center">${esc(addr)}</td></tr>
</table></td></tr></table></body></html>`;
}

/**
 * Send one email. Returns 'sent', 'logged' (no SMTP set up) or 'failed'.
 * o: { to, subject, heading, body (HTML), foot, replyTo, text }
 */
export async function send(o) {
	if (!o.to) return 'failed';
	const html = await layout(o.heading || o.subject, o.body, o.foot);
	const s = await settings();
	const from = env.MAIL_FROM || (env.SMTP_USER ? `${s.site.wordmark} <${env.SMTP_USER}>` : `${s.site.wordmark} <no-reply@localhost>`);
	const msg = { from, to: o.to, subject: o.subject, html, replyTo: o.replyTo || undefined, text: o.text || htmlToText(o.body) };
	if (env.MAIL_LOG) fs.appendFileSync(env.MAIL_LOG, JSON.stringify({ to: o.to, subject: o.subject, replyTo: o.replyTo || '', html: o.body, at: Date.now() }) + '\n');
	const t = tx();
	if (!t) {
		console.info(`[mail not sent: SMTP is not set up] to ${o.to}: ${o.subject}`);
		return 'logged';
	}
	try {
		await t.sendMail(msg);
		return 'sent';
	} catch (e) {
		console.error('[mail failed]', o.to, o.subject, e.message);
		return 'failed';
	}
}

const htmlToText = (h) =>
	String(h || '')
		.replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, '$2 ($1)')
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/(p|tr|h\d|li)>/gi, '\n\n')
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/\n{3,}/g, '\n\n')
		.trim();

/** A row-based table for amounts in emails. */
export function table(rows, c = {}) {
	const line = c.line || '#D3CABC';
	return (
		'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">' +
		rows
			.map(
				([a, b, strong]) =>
					`<tr><td style="padding:10px 0;border-bottom:1px solid ${line}${strong ? ';font-weight:600' : ''}">${a}</td><td align="right" style="padding:10px 0 10px 12px;border-bottom:1px solid ${line};white-space:nowrap${strong ? ';font-weight:600' : ''}">${b}</td></tr>`
			)
			.join('') +
		'</table>'
	);
}

export const button = (href, label) =>
	`<p style="margin:26px 0"><a href="${esc(href)}" style="display:inline-block;background:#22211F;color:#F5F2EC;padding:15px 30px;text-decoration:none;font-size:13px;letter-spacing:.09em;text-transform:uppercase">${esc(label)}</a></p>`;
