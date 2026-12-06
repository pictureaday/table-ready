// Table Ready — merge a guest's browser progress into the signed-in account
// Version: 0.1.0 | Updated: 2026-12-05 17:15 EST
import { json, error } from '@sveltejs/kit';
import { mergeGuestProgress } from '$lib/server/progress.js';

export async function POST({ locals, request }) {
	if (!locals.user) error(401, 'Sign in required');
	const text = await request.text();
	if (text.length > 500_000) error(413, 'Too large');
	let body;
	try {
		body = JSON.parse(text);
	} catch {
		error(400, 'Bad request');
	}
	if (!body || typeof body.items !== 'object' || Array.isArray(body.items)) error(400, 'Bad request');
	await mergeGuestProgress(locals.user.id, body.items);
	return json({ ok: true });
}
