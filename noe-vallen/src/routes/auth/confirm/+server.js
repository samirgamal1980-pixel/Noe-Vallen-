// Links in Supabase's sign-up and password emails land here.
import { redirect } from '@sveltejs/kit';

const safe = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/account');
export async function GET({ url, locals }) {
	const next = safe(url.searchParams.get('next'));
	const token_hash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type');
	const code = url.searchParams.get('code');
	let ok = false;
	if (token_hash && type) ok = !(await locals.supabase.auth.verifyOtp({ token_hash, type })).error;
	else if (code) ok = !(await locals.supabase.auth.exchangeCodeForSession(code)).error;
	if (ok) redirect(303, type === 'recovery' ? '/account/reset' : next);
	redirect(303, type === 'recovery' || next === '/account/reset' ? '/account/forgot?expired=1' : '/account/login?expired=1');
}
