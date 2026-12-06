// Table Ready — lesson page data
// Version: 0.1.0 | Updated: 2026-12-05 17:00 EST
import { error } from '@sveltejs/kit';
import { getContent } from '$lib/server/content.js';

export async function load({ params }) {
	const content = await getContent();
	const t = content.topics[params.id];
	if (!t) error(404, 'Not found');
	const tier = content.tiers.find((x) => x.n === t.tier);
	const idx = tier.topics.indexOf(t.id);
	const nextId = tier.topics[idx + 1];
	return {
		topic: { id: t.id, tier: t.tier, tierTitle: tier.title, title: t.lesson.title, summary: t.lesson.summary, html: t.lesson.html, scenarioCount: t.scenarios.length },
		next: nextId ? { id: nextId, title: content.topics[nextId].lesson.title } : null,
		refs: content.reference.filter((r) => r.topic === t.id).map((r) => ({ id: r.id, term: r.term }))
	};
}
