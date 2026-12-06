// Table Ready — root layout data: session user, their progress, topic index for progress bars
// Version: 0.1.0 | Updated: 2026-12-05 16:50 EST
import { getContent } from '$lib/server/content.js';
import { getProgress } from '$lib/server/progress.js';
import { smtpEnabled, config } from '$lib/server/config.js';

export async function load({ locals }) {
	const content = await getContent();
	const tiers = content.tiers.map((t) => ({
		n: t.n,
		title: t.title,
		tagline: t.tagline,
		topics: t.topics.map((id) => {
			const topic = content.topics[id];
			return { id, title: topic.lesson.title, summary: topic.lesson.summary, lessonId: id, scenarioIds: topic.scenarios.map((s) => s.id) };
		})
	}));
	return {
		user: locals.user,
		serverProgress: locals.user ? await getProgress(locals.user.id) : null,
		tiers,
		smtp: smtpEnabled(),
		allowRegistration: config.allowRegistration
	};
}
