#!/usr/bin/env node
// Table Ready — validate all content files and print a review summary
// Version: 0.1.0 | Updated: 2026-12-05 16:15 EST
// Usage: npm run content:check  [-- path/to/content]
import { loadContent } from '../src/lib/content/schema.js';

const dir = process.argv[2] || process.env.CONTENT_DIR || 'content';
const { content, errors, warnings } = await loadContent(dir);

for (const w of warnings) console.log(`⚠  ${w}`);
if (errors.length) {
	for (const e of errors) console.log(`✗  ${e}`);
	console.log(`\n${errors.length} error(s). Fix these before starting the app.`);
	process.exit(1);
}

let total = 0;
let checked = 0;
for (const tier of content.tiers) {
	console.log(`\nTier ${tier.n}: ${tier.title}`);
	for (const tid of tier.topics) {
		const t = content.topics[tid];
		const items = [t.lesson, ...t.scenarios];
		const c = items.filter((i) => i.status === 'checked').length;
		total += items.length;
		checked += c;
		console.log(`  ${tid.padEnd(36)} lesson ${t.lesson.status.padEnd(8)} scenarios ${String(t.scenarios.length).padStart(2)}  reviewed ${c}/${items.length}`);
	}
}
const refChecked = content.reference.filter((r) => r.status === 'checked').length;
console.log(`\nReference entries: ${content.reference.length} (${refChecked} checked)`);
console.log(`Lessons + scenarios reviewed: ${checked}/${total}`);
console.log('\n✓ Content is valid.');
