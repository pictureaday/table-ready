// Table Ready — create an account
// Version: 0.1.1 | Updated: 2026-12-05 19:10 EST
import { fail, redirect } from '@sveltejs/kit';
import { createUser, createSession, setSessionCookie, normalizeEmail, validEmail, createAuthToken } from '$lib/server/auth.js';
import { checkPasswordPolicy, MIN_LENGTH } from '$lib/server/password.js';
import { sendVerifyEmail } from '$lib/server/email.js';
import { config, smtpEnabled } from '$lib/server/config.js';
import { hit, LIMITS } from '$lib/server/ratelimit.js';
import { str, tooMany } from '$lib/server/forms.js';

export function load({ locals }) {
	if (locals.user) redirect(303, '/account');
	return { minLength: MIN_LENGTH };
}

export const actions = {
	default: async ({ locals, request, cookies }) => {
		if (!config.allowRegistration) return fail(403, { error: 'New sign-ups are currently closed.' });
		const fd = await request.formData();
		const email = normalizeEmail(str(fd, 'email', 254));
		const password = str(fd, 'password', 256);
		const confirm = str(fd, 'confirm', 256);

		// Honeypot: real people never see or fill this field.
		if (str(fd, 'website')) return fail(400, { email, error: 'Something went wrong. Please try again.' });

		const rl = hit(`register:${locals.ip}`, ...LIMITS.registerIp);
		if (!rl.ok) return tooMany(rl.retryAfterSec);

		if (!validEmail(email)) return fail(400, { email, error: 'Enter a valid email address.' });
		if (password !== confirm) return fail(400, { email, error: "The two passwords don't match." });
		const policy = await checkPasswordPolicy(password, email);
		if (policy) return fail(400, { email, error: policy });

		const user = await createUser(email, password);
		if (!user) {
			return fail(400, {
				email,
				error: "We couldn't create an account with that email. If you already have one, sign in or reset your password."
			});
		}
		if (smtpEnabled()) {
			const token = await createAuthToken(user.id, 'verify', 48 * 60);
			await sendVerifyEmail(user.email, token);
		}
		const { token, expires } = await createSession(user.id);
		setSessionCookie(cookies, token, expires);
		redirect(303, '/account?welcome=1');
	}
};
