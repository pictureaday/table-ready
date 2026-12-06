// Table Ready — small helpers for account form actions
// Version: 0.1.0 | Updated: 2026-12-05 17:15 EST
import { fail } from '@sveltejs/kit';

export const str = (fd, k, max = 500) => String(fd.get(k) ?? '').slice(0, max);

export function tooMany(retryAfterSec) {
	const mins = Math.max(1, Math.ceil(retryAfterSec / 60));
	return fail(429, { error: `Too many attempts. Please wait about ${mins} minute${mins === 1 ? '' : 's'} and try again.` });
}

/** Only allow redirects back into this site. */
export function safeRedirect(target, fallback = '/') {
	return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\') ? target : fallback;
}
