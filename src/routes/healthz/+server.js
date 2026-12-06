// Table Ready — health check for Docker
// Version: 0.1.0 | Updated: 2026-12-05 17:15 EST
import { db } from '$lib/server/db.js';

export async function GET() {
	try {
		await db()`SELECT 1`;
		return new Response('ok', { headers: { 'cache-control': 'no-store' } });
	} catch {
		return new Response('db unavailable', { status: 503 });
	}
}
