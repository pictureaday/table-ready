#!/usr/bin/env node
// Table Ready — render all content (with answers) into one HTML file for spot-checking
// Version: 0.1.1 | Updated: 2026-12-06 09:30 EST
// Usage: npm run content:review [-- --tier 1] [-- --out review.html] [-- --drafts]
import { writeFile } from 'node:fs/promises';
import { marked } from 'marked';
import { loadContent } from '../src/lib/content/schema.js';

const args = process.argv.slice(2);
const opt = (name, d) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : d;
};
const onlyTier = opt('tier') !== undefined ? Number(opt('tier')) : null; // tier 0 is valid, so compare with null
const out = opt('out', 'content-review.html');
const draftsOnly = args.includes('--drafts');

const { content, errors } = await loadContent(process.env.CONTENT_DIR || 'content');
if (errors.length) {
	console.error(errors.join('\n'));
	process.exit(1);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const badge = (s) => `<span class="badge ${s}">${s}</span>`;

function scenarioHtml(s, file) {
	let body = '';
	if (s.card?.length) body += `<table class="card">${s.card.map((r) => `<tr><th>${esc(r.label)}</th><td>${esc(r.value)}</td></tr>`).join('')}</table>`;
	if (s.type === 'turn') {
		for (const sl of s.slots) {
			body += `<h5>${esc(sl.name)}</h5><ul>${sl.options
				.map((o) => `<li class="${o.legal ? 'ok' : 'no'}"><b>${o.legal ? '✓ legal' : '✗ illegal'}</b> ${esc(o.text)}<div class="why">${esc(o.why)}</div></li>`)
				.join('')}</ul>`;
		}
		if (s.conflicts.length)
			body += `<h5>Illegal combinations</h5><ul>${s.conflicts.map((c) => `<li class="no"><code>${c.options.join(' + ')}</code><div class="why">${esc(c.why)}</div></li>`).join('')}</ul>`;
	} else {
		body += `<ul>${s.options
			.map((o) => `<li class="${o.correct ? 'ok' : 'no'}"><b>${o.correct ? '✓' : '✗'}</b> ${esc(o.text)}<div class="why">${esc(o.why)}</div></li>`)
			.join('')}</ul>`;
	}
	return `<article class="scenario" id="${s.id}">
<h4>${esc(s.title)} ${badge(s.status)} <small>${s.type} · <code>${s.id}</code></small></h4>
<p class="sit">${esc(s.situation)}</p>
<p class="prompt"><b>${esc(s.prompt)}</b></p>
${body}
<p class="take">Takeaway: ${esc(s.takeaway)}</p>
<p class="file">${esc(file)}</p>
</article>`;
}

let html = '';
let toc = '';
for (const tier of content.tiers) {
	if (onlyTier !== null && tier.n !== onlyTier) continue;
	html += `<h1 id="tier${tier.n}">Tier ${tier.n}: ${esc(tier.title)}</h1>`;
	toc += `<li><a href="#tier${tier.n}">Tier ${tier.n}: ${esc(tier.title)}</a><ul>`;
	for (const tid of tier.topics) {
		const t = content.topics[tid];
		const scen = draftsOnly ? t.scenarios.filter((s) => s.status === 'draft') : t.scenarios;
		toc += `<li><a href="#${tid}">${esc(t.lesson.title)}</a> (${scen.length})</li>`;
		html += `<section id="${tid}"><h2>${esc(t.lesson.title)} ${badge(t.lesson.status)}</h2><p class="file">${esc(t.lesson.file)}</p>`;
		if (!draftsOnly || t.lesson.status === 'draft') html += `<div class="lesson">${marked.parse(t.lesson.body)}</div>`;
		html += `<h3>Scenarios</h3>${scen.map((s) => scenarioHtml(s, t.scenarioFile)).join('')}`;
		const refs = content.reference.filter((r) => r.topic === tid && (!draftsOnly || r.status === 'draft'));
		if (refs.length)
			html += `<h3>Reference entries</h3><dl>${refs.map((r) => `<dt>${esc(r.term)} ${badge(r.status)} <code>${r.id}</code></dt><dd>${marked.parseInline(r.text)}</dd>`).join('')}</dl><p class="file">reference.yaml</p>`;
		html += `</section>`;
	}
	toc += `</ul></li>`;
}

const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Table Ready content review${onlyTier !== null ? ` (Tier ${onlyTier})` : ''}</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;max-width:860px;margin:0 auto;padding:1rem;color:#2b2622;background:#faf7f0}
h1{border-bottom:3px solid #8b2e2a;padding-bottom:.3rem;margin-top:2.5rem}h2{margin-top:2rem;color:#8b2e2a}
.lesson{background:#fff;border:1px solid #e3dccb;border-radius:8px;padding:.5rem 1rem}
.lesson table,.card{border-collapse:collapse;margin:.5rem 0}.lesson td,.lesson th,.card td,.card th{border:1px solid #e3dccb;padding:.25rem .5rem;text-align:left}
blockquote{margin:.5rem 0;padding:.25rem .75rem;border-left:4px solid #b08a3e;background:#f5eedc}
.scenario{background:#fff;border:1px solid #e3dccb;border-radius:8px;padding:.5rem 1rem;margin:1rem 0}
.scenario h4{margin:.25rem 0}.scenario small{color:#776;font-weight:400}
ul{padding-left:1.2rem}li{margin:.35rem 0}li.ok b{color:#2f6b3a}li.no b{color:#a33}.why{color:#555;font-size:.92em}
.take{background:#eef4ef;padding:.4rem .6rem;border-radius:6px}.file{color:#998;font-size:.8em;font-family:monospace}
.badge{font-size:.7rem;padding:.1rem .4rem;border-radius:4px;vertical-align:middle;font-weight:600}
.badge.draft{background:#f6e3b4;color:#6b4e00}.badge.checked{background:#cde8d2;color:#1d5a2a}
dt{font-weight:600;margin-top:.5rem}dd{margin-left:1rem}code{font-size:.85em}
</style></head><body>
<p><b>Table Ready content review</b>${onlyTier !== null ? ` · Tier ${onlyTier}` : ''}. Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.
To mark something reviewed, change <code>status: draft</code> to <code>status: checked</code> in the file shown under it.</p>
<ul>${toc}</ul>${html}</body></html>`;

await writeFile(out, page);
console.log(`Wrote ${out}`);
