// Table Ready — problem reports from signed-in users (lesson, scenario or page)
// Version: 0.1.0 | Updated: 2026-12-06 11:00 EST
import { json, error } from '@sveltejs/kit';
import { validateReport } from '$lib/feedback-rules.js';
import { createReport, contentExists } from '$lib/server/feedback.js';
import { hit, LIMITS } from '$lib/server/ratelimit.js';

export async function POST({ locals, request }) {
	if (!locals.user) error(401, 'Sign in to report a problem');
	const body = await request.json().catch(() => null);
	const v = validateReport(body, await contentExists());
	if (!v.ok) return json({ error: v.error }, { status: 400 });
	const rl = hit(`report:${locals.user.id}`, ...LIMITS.reportUser);
	if (!rl.ok) return json({ error: 'You have sent a lot of reports recently. Please try again later.' }, { status: 429 });
	await createReport(locals.user.id, v.value);
	return json({ ok: true });
}
