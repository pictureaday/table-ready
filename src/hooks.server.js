// Table Ready — server hooks: startup, sessions, origin checks, security headers
// Version: 0.1.1 | Updated: 2026-12-05 19:10 EST
import { error } from '@sveltejs/kit';
import { assertConfig } from '$lib/server/config.js';
import { waitForDb, migrate } from '$lib/server/db.js';
import { initContent } from '$lib/server/content.js';
import { SESSION_COOKIE, validateSession, setSessionCookie, purgeExpired } from '$lib/server/auth.js';

/** Runs once when the server starts. */
export async function init() {
	assertConfig();
	await waitForDb();
	await migrate();
	await initContent();
	await purgeExpired();
	setInterval(() => purgeExpired().catch(() => {}), 6 * 3600_000).unref?.();
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
const PROXY_HOPS = Math.max(0, Number(process.env.TRUST_PROXY_HOPS || 0));

/**
 * Client IP for rate limiting. Behind a reverse proxy (TRUST_PROXY_HOPS=1 for Nginx Proxy Manager),
 * use the address the proxy appended to X-Forwarded-For; fall back to the socket address when the
 * header is missing (e.g. a request that didn't come through the proxy) instead of failing.
 */
function clientIp(event) {
	if (PROXY_HOPS > 0) {
		const parts = (event.request.headers.get('x-forwarded-for') || '')
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);
		if (parts.length >= PROXY_HOPS) return parts[parts.length - PROXY_HOPS];
	}
	try {
		return event.getClientAddress();
	} catch {
		return 'unknown';
	}
}

export async function handle({ event, resolve }) {
	event.locals.ip = clientIp(event);

	// JSON API calls must come from our own pages (form posts are covered by SvelteKit's checkOrigin).
	if (!SAFE.has(event.request.method) && event.url.pathname.startsWith('/api/')) {
		const origin = event.request.headers.get('origin');
		if (!origin || origin !== event.url.origin) error(403, 'Cross-site request blocked');
	}

	event.locals.user = null;
	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		const s = await validateSession(token);
		if (s) {
			event.locals.user = s.user;
			event.locals.sessionToken = token;
			setSessionCookie(event.cookies, token, s.expires);
		} else {
			event.cookies.delete(SESSION_COOKIE, { path: '/' });
		}
	}

	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	if (event.url.pathname.startsWith('/account') || event.url.pathname.startsWith('/admin')) {
		response.headers.set('Cache-Control', 'no-store');
	}
	return response;
}

export function handleError({ error: err, status }) {
	if (status !== 404) console.error('[error]', err);
	return { message: status === 404 ? 'Not found' : 'Something went wrong' };
}
