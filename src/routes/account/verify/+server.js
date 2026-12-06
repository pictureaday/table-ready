// Table Ready — confirm an email address from the emailed link
// Version: 0.1.0 | Updated: 2026-12-05 17:30 EST
import { redirect } from '@sveltejs/kit';
import { consumeAuthToken } from '$lib/server/auth.js';
import { db } from '$lib/server/db.js';

export async function GET({ url, locals }) {
	const userId = await consumeAuthToken(url.searchParams.get('token'), 'verify');
	if (userId) await db()`UPDATE users SET email_verified = true WHERE id = ${userId}`;
	const ok = userId ? 'verified=1' : 'verifyfailed=1';
	redirect(303, locals.user ? `/account?${ok}` : `/account/login?${ok}`);
}
