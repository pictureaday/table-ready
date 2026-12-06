// Table Ready — account settings: password, verification, progress reset, deletion, sign out
// Version: 0.1.1 | Updated: 2026-12-05 19:10 EST
import { fail, redirect } from '@sveltejs/kit';
import {
	findUserByEmail,
	setPassword,
	deleteUser,
	deleteSession,
	clearSessionCookie,
	createSession,
	setSessionCookie,
	createAuthToken
} from '$lib/server/auth.js';
import { verifyPassword, checkPasswordPolicy } from '$lib/server/password.js';
import { resetProgress } from '$lib/server/progress.js';
import { sendVerifyEmail } from '$lib/server/email.js';
import { smtpEnabled } from '$lib/server/config.js';
import { hit, LIMITS } from '$lib/server/ratelimit.js';
import { str, tooMany } from '$lib/server/forms.js';

function requireUser(locals) {
	if (!locals.user) redirect(303, '/account/login?next=/account');
	return locals.user;
}

/** Re-check the current password before sensitive changes (rate-limited). */
async function confirmPassword(user, password, ip) {
	const rl = hit(`confirm:${user.id}:${ip}`, ...LIMITS.loginEmailFail);
	if (!rl.ok) return { limited: rl.retryAfterSec };
	const row = await findUserByEmail(user.email);
	return { ok: Boolean(row && (await verifyPassword(row.password_hash, password))) };
}

export function load({ locals, url }) {
	const user = requireUser(locals);
	return { welcome: url.searchParams.has('welcome'), verified: url.searchParams.has('verified'), email: user.email, emailVerified: user.emailVerified };
}

export const actions = {
	logout: async ({ locals, cookies }) => {
		await deleteSession(locals.sessionToken);
		clearSessionCookie(cookies);
		redirect(303, '/');
	},

	password: async ({ locals, request, cookies }) => {
		const user = requireUser(locals);
		const fd = await request.formData();
		const current = str(fd, 'current', 256);
		const next = str(fd, 'next', 256);
		const confirm = str(fd, 'confirm', 256);
		const c = await confirmPassword(user, current, locals.ip);
		if (c.limited) return tooMany(c.limited);
		if (!c.ok) return fail(400, { section: 'password', error: 'Your current password is not right.' });
		if (next !== confirm) return fail(400, { section: 'password', error: "The new passwords don't match." });
		const policy = await checkPasswordPolicy(next, user.email);
		if (policy) return fail(400, { section: 'password', error: policy });
		await setPassword(user.id, next); // also signs out all sessions
		const { token, expires } = await createSession(user.id);
		setSessionCookie(cookies, token, expires);
		return { section: 'password', success: 'Password changed. Other devices have been signed out.' };
	},

	resend: async ({ locals }) => {
		const user = requireUser(locals);
		if (!smtpEnabled()) return fail(400, { section: 'verify', error: 'Email is not set up on this server yet.' });
		const rl = hit(`resend:${user.id}:${locals.ip}`, 3, 60 * 60_000);
		if (!rl.ok) return tooMany(rl.retryAfterSec);
		const token = await createAuthToken(user.id, 'verify', 48 * 60);
		const sent = await sendVerifyEmail(user.email, token);
		return sent ? { section: 'verify', success: 'Verification email sent.' } : fail(500, { section: 'verify', error: "Couldn't send the email. Try again later." });
	},

	signoutall: async ({ locals, cookies }) => {
		const user = requireUser(locals);
		const { db } = await import('$lib/server/db.js');
		await db()`DELETE FROM sessions WHERE user_id = ${user.id}`;
		clearSessionCookie(cookies);
		redirect(303, '/account/login');
	},

	resetprogress: async ({ locals }) => {
		const user = requireUser(locals);
		await resetProgress(user.id);
		return { section: 'progress', success: 'Your progress has been reset.' };
	},

	delete: async ({ locals, request, cookies }) => {
		const user = requireUser(locals);
		const fd = await request.formData();
		const c = await confirmPassword(user, str(fd, 'password', 256), locals.ip);
		if (c.limited) return tooMany(c.limited);
		if (!c.ok) return fail(400, { section: 'delete', error: 'Password is not right.' });
		await deleteUser(user.id);
		clearSessionCookie(cookies);
		redirect(303, '/?deleted=1');
	}
};
