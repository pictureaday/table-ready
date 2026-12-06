// Table Ready — simple in-memory sliding-window rate limiter (single app container)
// Version: 0.1.1 | Updated: 2026-12-06 11:00 EST

const buckets = new Map();

/**
 * Record a hit for `key` and report whether it is within `limit` hits per `windowMs`.
 * @returns {{ ok: boolean, retryAfterSec: number }}
 */
export function hit(key, limit, windowMs) {
	const now = Date.now();
	const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
	if (list.length >= limit) {
		buckets.set(key, list);
		return { ok: false, retryAfterSec: Math.ceil((windowMs - (now - list[0])) / 1000) };
	}
	list.push(now);
	buckets.set(key, list);
	return { ok: true, retryAfterSec: 0 };
}

/** Check without recording. */
export function peek(key, limit, windowMs) {
	const now = Date.now();
	const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
	return list.length < limit;
}

export function reset(key) {
	buckets.delete(key);
}

// Periodic cleanup so the map does not grow forever.
setInterval(() => {
	const now = Date.now();
	for (const [k, list] of buckets) {
		if (!list.length || now - list[list.length - 1] > 24 * 3600_000) buckets.delete(k);
	}
}, 3600_000).unref?.();

export const LIMITS = {
	loginIp: [20, 15 * 60_000],
	loginEmailFail: [6, 15 * 60_000],
	registerIp: [5, 60 * 60_000],
	forgotIp: [5, 60 * 60_000],
	forgotEmail: [3, 60 * 60_000],
	progressIp: [600, 60_000],
	reportUser: [20, 60 * 60_000],
	requestUser: [5, 24 * 60 * 60_000],
	voteUser: [120, 60_000]
};
