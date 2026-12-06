// Table Ready — sign in
// Version: 0.1.1 | Updated: 2026-12-05 19:10 EST
import { fail, redirect } from '@sveltejs/kit';
import { authenticate, createSession, setSessionCookie, normalizeEmail } from '$lib/server/auth.js';
import { hit, peek, reset, LIMITS } from '$lib/server/ratelimit.js';
import { str, tooMany, safeRedirect } from '$lib/server/forms.js';

export function load({ locals, url }) {
	if (locals.user) redirect(303, safeRedirect(url.searchParams.get('next')));
	return { reset: url.searchParams.has('reset') };
}

export const actions = {
	default: async ({ locals, request, cookies, url }) => {
		const fd = await request.formData();
		const email = normalizeEmail(str(fd, 'email', 254));
		const password = str(fd, 'password', 256);
		const ip = locals.ip;

		const ipHit = hit(`login-ip:${ip}`, ...LIMITS.loginIp);
		if (!ipHit.ok) return tooMany(ipHit.retryAfterSec);
		const failKey = `login-fail:${email}`;
		if (!peek(failKey, ...LIMITS.loginEmailFail)) return tooMany(15 * 60);

		if (!email || !password) return fail(400, { email, error: 'Enter your email and password.' });

		const user = await authenticate(email, password);
		if (!user) {
			hit(failKey, ...LIMITS.loginEmailFail);
			return fail(400, { email, error: 'That email and password combination is not right.' });
		}
		reset(failKey);
		const { token, expires } = await createSession(user.id);
		setSessionCookie(cookies, token, expires);
		redirect(303, safeRedirect(url.searchParams.get('next')));
	}
};
