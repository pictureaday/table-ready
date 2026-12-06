// Table Ready — loads content once at startup and serves it to routes
// Version: 0.1.0 | Updated: 2026-12-05 14:30 EST
import { marked } from 'marked';
import { loadContent } from '../content/schema.js';
import { config } from './config.js';

let cache;

export async function initContent() {
	const { content, errors, warnings } = await loadContent(config.contentDir);
	for (const w of warnings) console.warn('[content] warning:', w);
	if (errors.length) {
		for (const e of errors) console.error('[content] error:', e);
		throw new Error(`Content failed validation (${errors.length} errors). Run "npm run content:check" for details.`);
	}
	// Pre-render lesson Markdown (content is trusted: it comes from this repo / your mounted folder).
	for (const t of Object.values(content.topics)) t.lesson.html = marked.parse(t.lesson.body);
	for (const r of content.reference) r.html = marked.parse(r.text);
	cache = content;
	const n = Object.values(content.topics).reduce((a, t) => a + t.scenarios.length, 0);
	console.log(`[content] loaded ${Object.keys(content.topics).length} topics, ${n} scenarios, ${content.reference.length} reference entries`);
	return content;
}

export async function getContent() {
	return cache ?? initContent();
}

/** Strip review fields before sending content to browsers. */
export function publicScenario(s) {
	const { status, ...rest } = s;
	return rest;
}
