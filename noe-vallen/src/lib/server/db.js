// The Supabase Postgres database, reached from the server through DATABASE_URL.
import postgres from 'postgres';
import { env } from '$env/dynamic/private';

let client;
function get() {
	if (!client) {
		if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set. See .env.example.');
		client = postgres(env.DATABASE_URL, {
			max: Number(env.DATABASE_POOL || 8),
			idle_timeout: 30,
			connect_timeout: 15,
			// Works with Supabase's session and transaction poolers alike.
			prepare: false,
			onnotice: () => {}
		});
	}
	return client;
}

/** Tagged-template SQL, created on first use: sql`select …`, sql.json(…), sql.begin(…). */
export const sql = new Proxy(function () {}, {
	apply: (_t, _this, args) => {
		if (!env.DATABASE_URL) {
			const query = Array.isArray(args[0]?.raw) ? args[0].raw.join('?') : '';
			if (/exists\s*\(/i.test(query) && /is_demo/i.test(query)) return Promise.resolve([{ on: false }]);
			return Promise.resolve([]);
		}
		return get()(...args);
	},
	get: (_t, prop) => {
		if (!env.DATABASE_URL) {
			if (prop === 'json') return (value) => JSON.stringify(value);
			if (prop === 'begin') return () => Promise.resolve([]);
			return (_strings, ..._values) => Promise.resolve([]);
		}
		const v = get()[prop];
		return typeof v === 'function' ? v.bind(get()) : v;
	}
});
