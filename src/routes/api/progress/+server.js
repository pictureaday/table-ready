// Table Ready — progress API for signed-in users
// Version: 0.1.1 | Updated: 2026-12-05 19:10 EST
import { json, error } from '@sveltejs/kit';
import { getProgress, recordEvent, validItemId } from '$lib/server/progress.js';
import { hit, LIMITS } from '$lib/server/ratelimit.js';

export async function GET({ locals }) {
	if (!locals.user) error(401, 'Sign in required');
	return json(await getProgress(locals.user.id));
}

export async function POST({ locals, request }) {
	if (!locals.user) error(401, 'Sign in required');
	if (!hit(`progress:${locals.ip}`, ...LIMITS.progressIp).ok) error(429, 'Too many requests');
	const body = await request.json().catch(() => null);
	if (!body || !validItemId(body.itemId)) error(400, 'Bad request');
	await recordEvent(locals.user.id, body.itemId, Boolean(body.correct));
	return json({ ok: true });
}
