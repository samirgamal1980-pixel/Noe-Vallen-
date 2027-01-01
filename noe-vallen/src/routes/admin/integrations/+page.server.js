import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';
import { whatsappNumber } from '$lib/server/whatsapp.js';
import { provider } from '$lib/server/payments.js';

export async function load({ locals }) {
	if ((await locals.user())?.role !== 'owner') error(403, 'Only the owner can view integration settings.');
	return {
		services: [
			{ name: 'WhatsApp checkout', configured: !!whatsappNumber() },
			{ name: 'Email (SMTP)', configured: !!env.SMTP_HOST },
			{ name: 'Supabase', configured: !!(publicEnv.PUBLIC_SUPABASE_URL && publicEnv.PUBLIC_SUPABASE_PUBLISHABLE_KEY && env.DATABASE_URL) },
			{ name: 'Hosted bespoke payments', configured: !!provider() }
		]
	};
}
