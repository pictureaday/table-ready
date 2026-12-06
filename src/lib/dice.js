// Table Ready — fair dice helpers for the sims
// Version: 0.1.0 | Updated: 2026-12-05 17:45 EST

/** Uniform integer 1..sides using the browser's crypto RNG (rejection sampling, no modulo bias). */
export function roll(sides) {
	const buf = new Uint32Array(1);
	const limit = Math.floor(0x100000000 / sides) * sides;
	let x;
	do {
		crypto.getRandomValues(buf);
		x = buf[0];
	} while (x >= limit);
	return (x % sides) + 1;
}

/** d20 with optional advantage ('adv'), disadvantage ('dis') or none. */
export function d20(mode = 'none') {
	const a = roll(20);
	if (mode === 'none') return { rolls: [a], kept: a };
	const b = roll(20);
	return { rolls: [a, b], kept: mode === 'adv' ? Math.max(a, b) : Math.min(a, b) };
}
