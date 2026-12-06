// Table Ready — request a password reset email
// Version: 0.1.1 | Updated: 2026-12-05 19:10 EST
import { fail } from '@sveltejs/kit';
import { findUserByEmail, createAuthToken, normalizeEmail, validEmail } from '$lib/server/auth.js';
import { sendResetEmail } from '$lib/server/email.js';
import { smtpEnabled } from '$lib/server/config.js';
import { hit, LIMITS } from '$lib/server/ratelimit.js';
import { str, tooMany } from '$lib/server/forms.js';

export const actions = {
	default: async ({ locals, request }) => {
		if (!smtpEnabled()) return fail(400, { error: 'Password reset by email is not set up yet.' });
		const fd = await request.formData();
		const email = normalizeEmail(str(fd, 'email', 254));
		if (!validEmail(email)) return fail(400, { email, error: 'Enter a valid email address.' });
		const a = hit(`forgot-ip:${locals.ip}`, ...LIMITS.forgotIp);
		if (!a.ok) return tooMany(a.retryAfterSec);
		// Same response whether or not the account exists, so this form can't be used to discover accounts.
		if (hit(`forgot-email:${email}`, ...LIMITS.forgotEmail).ok) {
			const user = await findUserByEmail(email);
			if (user) {
				const token = await createAuthToken(user.id, 'reset', 60);
				await sendResetEmail(user.email, token);
			}
		}
		return { sent: true };
	}
};
