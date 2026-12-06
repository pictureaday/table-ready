// Table Ready — mixed review: a random set of scenarios from one tier
// Version: 0.1.0 | Updated: 2026-12-05 17:05 EST
import { error } from '@sveltejs/kit';
import { getContent, publicScenario } from '$lib/server/content.js';
import { randomInt } from 'node:crypto';

export async function load({ params }) {
	const content = await getContent();
	const tier = content.tiers.find((t) => String(t.n) === params.n);
	if (!tier) error(404, 'Not found');
	const pool = tier.topics.flatMap((id) => content.topics[id].scenarios);
	for (let i = pool.length - 1; i > 0; i--) {
		const j = randomInt(i + 1);
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
	return {
		tier: { n: tier.n, title: tier.title },
		scenarios: pool.slice(0, 10).map(publicScenario),
		refTerms: Object.fromEntries(content.reference.map((r) => [r.id, r.term]))
	};
}
