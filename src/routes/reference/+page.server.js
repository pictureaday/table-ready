// Table Ready — quick reference data
// Version: 0.1.1 | Updated: 2026-12-06 10:15 EST
import { getContent } from '$lib/server/content.js';

export async function load() {
	const content = await getContent();
	return {
		tierNumbers: content.tiers.map((t) => t.n),
		entries: content.reference
			.map((r) => ({ id: r.id, term: r.term, aliases: r.aliases, tier: r.tier, topic: r.topic, topicTitle: content.topics[r.topic]?.lesson.title, html: r.html, text: r.text }))
			.sort((a, b) => a.term.localeCompare(b.term))
	};
}
