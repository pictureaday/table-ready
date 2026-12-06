// Table Ready — choose a new password from an emailed reset link
// Version: 0.1.0 | Updated: 2026-12-05 17:30 EST
import { fail, redirect } from '@sveltejs/kit';
import { createHash } from 'node:crypto';
import { consumeAuthToken, setPassword } from '$lib/server/auth.js';
import { checkPasswordPolicy } from '$lib/server/password.js';
import { db } from '$lib/server/db.js';
import { str } from '$lib/server/forms.js';

async function tokenInfo(token) {
	if (!token || token.length > 100) return null;
	const h = createHash('sha256').update(token).digest('hex');
	const [row] = await db()`
		SELECT t.user_id, u.email FROM auth_tokens t JOIN users u ON u.id = t.user_id
		WHERE t.token_hash = ${h} AND t.kind = 'reset' AND t.used_at IS NULL AND t.expires_at > now()`;
	return row || null;
}

export async function load({ url }) {
	const info = await tokenInfo(url.searchParams.get('token'));
	return { valid: Boolean(info) };
}

export const actions = {
	default: async ({ request, url }) => {
		const token = url.searchParams.get('token');
		const info = await tokenInfo(token);
		if (!info) return fail(400, { error: 'This reset link has expired or was already used.' });
		const fd = await request.formData();
		const pw = str(fd, 'password', 256);
		if (pw !== str(fd, 'confirm', 256)) return fail(400, { error: "The passwords don't match." });
		const policy = await checkPasswordPolicy(pw, info.email);
		if (policy) return fail(400, { error: policy });
		const userId = await consumeAuthToken(token, 'reset');
		if (!userId) return fail(400, { error: 'This reset link has expired or was already used.' });
		await setPassword(userId, pw);
		// Clicking the emailed link also proves the address works.
		await db()`UPDATE users SET email_verified = true WHERE id = ${userId}`;
		redirect(303, '/account/login?reset=1');
	}
};
