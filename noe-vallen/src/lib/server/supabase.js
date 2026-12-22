// Supabase clients: one per request for the visitor's own session (made in hooks.server.js),
// and one with the secret key for Storage uploads and account administration on the server.
import { createClient } from '@supabase/supabase-js';
import { env as pub } from '$env/dynamic/public';
import { env } from '$env/dynamic/private';

let admin;
export function supabaseAdmin() {
	if (!admin) {
		if (!pub.PUBLIC_SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error('PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set. See .env.example.');
		admin = createClient(pub.PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
			auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
		});
	}
	return admin;
}

export const storage = (bucket) => supabaseAdmin().storage.from(bucket);
