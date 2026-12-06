// Table Ready — practice page data for one topic
// Version: 0.1.0 | Updated: 2026-12-05 17:00 EST
import { error } from '@sveltejs/kit';
import { getContent, publicScenario } from '$lib/server/content.js';

export async function load({ params }) {
	const content = await getContent();
	const t = content.topics[params.id];
	if (!t || !t.scenarios.length) error(404, 'Not found');
	const tier = content.tiers.find((x) => x.n === t.tier);
	const nextId = tier.topics[tier.topics.indexOf(t.id) + 1];
	return {
		topic: { id: t.id, tier: t.tier, title: t.lesson.title },
		scenarios: t.scenarios.map(publicScenario),
		refTerms: Object.fromEntries(content.reference.map((r) => [r.id, r.term])),
		next: nextId ? { id: nextId, title: content.topics[nextId].lesson.title } : null
	};
}
