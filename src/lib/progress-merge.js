// Table Ready — shared progress-record merge rule (used by server merge and tests)
// Version: 0.1.0 | Updated: 2026-12-05 14:25 EST

const int = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Math.min(100000, Math.floor(Number(n)))) : 0);

function clean(r) {
	if (!r || typeof r !== 'object') return null;
	const t = Date.parse(r.updatedAt);
	return {
		attempts: int(r.attempts),
		correctCount: int(r.correctCount),
		lastCorrect: Boolean(r.lastCorrect),
		completed: Boolean(r.completed),
		updatedAt: Number.isFinite(t) && t <= Date.now() + 60_000 ? new Date(t).toISOString() : new Date(0).toISOString()
	};
}

/** Combine two progress records for the same item: keep the larger counts, OR completion, newest "last" result. */
export function mergeRecord(a, b) {
	const x = clean(a);
	const y = clean(b);
	if (!x) return y;
	if (!y) return x;
	const newer = Date.parse(x.updatedAt) >= Date.parse(y.updatedAt) ? x : y;
	return {
		attempts: Math.max(x.attempts, y.attempts),
		correctCount: Math.min(Math.max(x.correctCount, y.correctCount), Math.max(x.attempts, y.attempts)),
		lastCorrect: newer.lastCorrect,
		completed: x.completed || y.completed,
		updatedAt: newer.updatedAt
	};
}
