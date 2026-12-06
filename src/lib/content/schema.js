// Table Ready — content schema, parsing and cross-checks (shared by the app and /scripts)
// Version: 0.2.0 | Updated: 2026-12-06 09:30 EST
import { z } from 'zod';
import YAML from 'yaml';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const id = z.string().regex(/^[a-z0-9-]+$/, 'ids use lowercase letters, digits and dashes');
const status = z.enum(['draft', 'checked']);

/** Tier numbers, in display order. Tier 1 = absolute basics for brand-new players. */
export const TIERS = [1, 2, 3, 4];
const tierNo = z.number().int().min(TIERS[0]).max(TIERS[TIERS.length - 1]);

export const TierFile = z.object({
	tiers: z
		.array(
			z.object({
				n: tierNo,
				title: z.string(),
				tagline: z.string(),
				topics: z.array(id).min(1)
			})
		)
		.length(TIERS.length)
});

export const LessonMeta = z.object({
	id,
	title: z.string(),
	tier: tierNo,
	summary: z.string(),
	status
}).strict();

const CardRow = z.object({ label: z.string(), value: z.union([z.string(), z.number()]) }).strict();

const Choice = z.object({ id, text: z.string(), correct: z.boolean(), why: z.string() }).strict();
const TurnOption = z.object({ id, text: z.string(), legal: z.boolean(), why: z.string() }).strict();

const ScenarioBase = {
	id,
	status,
	title: z.string(),
	situation: z.string(),
	card: z.array(CardRow).optional(),
	prompt: z.string(),
	takeaway: z.string(),
	refs: z.array(id).default([])
};

export const Scenario = z.discriminatedUnion('type', [
	z.object({ ...ScenarioBase, type: z.literal('single'), options: z.array(Choice).min(2) }).strict(),
	z.object({ ...ScenarioBase, type: z.literal('multi'), options: z.array(Choice).min(2) }).strict(),
	z.object({
		...ScenarioBase,
		type: z.literal('turn'),
		slots: z.array(z.object({ name: z.string(), options: z.array(TurnOption).min(2) })).min(1),
		conflicts: z.array(z.object({ options: z.tuple([id, id]), why: z.string() })).default([])
	}).strict()
]);

export const ScenarioFile = z.object({ topic: id, scenarios: z.array(Scenario).min(1) });

export const ReferenceFile = z.object({
	entries: z.array(
		z.object({
			id,
			term: z.string(),
			aliases: z.array(z.string()).default([]),
			tier: tierNo,
			topic: id,
			status,
			text: z.string()
		})
	)
});

function splitFrontmatter(src, file) {
	const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	if (!m) throw new Error(`${file}: missing --- frontmatter --- block`);
	return { meta: YAML.parse(m[1]), body: m[2].trim() };
}

function fmtZod(file, err) {
	return err.issues.map((i) => `${file}: ${i.path.join('.') || '(root)'}: ${i.message}`);
}

/**
 * Load and validate everything under `dir`.
 * @returns {{ content: object|null, errors: string[], warnings: string[] }}
 */
export async function loadContent(dir) {
	const errors = [];
	const warnings = [];
	const read = async (rel) => readFile(path.join(dir, rel), 'utf8');

	let tiers;
	try {
		const r = TierFile.safeParse(YAML.parse(await read('tiers.yaml')));
		if (!r.success) errors.push(...fmtZod('tiers.yaml', r.error));
		else tiers = r.data.tiers;
	} catch (e) {
		errors.push(`tiers.yaml: ${e.message}`);
	}

	const lessons = {};
	const scenarioSets = {};
	for (const t of TIERS) {
		let files = [];
		try {
			files = await readdir(path.join(dir, `tier${t}`));
		} catch {
			continue;
		}
		for (const f of files.sort()) {
			const rel = `tier${t}/${f}`;
			try {
				if (f.endsWith('.md')) {
					const { meta, body } = splitFrontmatter(await read(rel), rel);
					const r = LessonMeta.safeParse(meta);
					if (!r.success) errors.push(...fmtZod(rel, r.error));
					else {
						if (r.data.tier !== t) errors.push(`${rel}: tier ${r.data.tier} but file is in tier${t}/`);
						if (lessons[r.data.id]) errors.push(`${rel}: duplicate lesson id ${r.data.id}`);
						lessons[r.data.id] = { ...r.data, body, file: rel };
					}
				} else if (f.endsWith('.scenarios.yaml')) {
					const r = ScenarioFile.safeParse(YAML.parse(await read(rel)));
					if (!r.success) errors.push(...fmtZod(rel, r.error));
					else scenarioSets[r.data.topic] = { scenarios: r.data.scenarios, file: rel, tier: t };
				}
			} catch (e) {
				errors.push(`${rel}: ${e.message}`);
			}
		}
	}

	let reference = [];
	try {
		const r = ReferenceFile.safeParse(YAML.parse(await read('reference.yaml')));
		if (!r.success) errors.push(...fmtZod('reference.yaml', r.error));
		else reference = r.data.entries;
	} catch (e) {
		errors.push(`reference.yaml: ${e.message}`);
	}

	if (errors.length) return { content: null, errors, warnings };

	// ---- Cross-checks ----------------------------------------------------------
	const refIds = new Set();
	for (const e of reference) {
		if (refIds.has(e.id)) errors.push(`reference.yaml: duplicate id ${e.id}`);
		refIds.add(e.id);
		if (!lessons[e.topic]) errors.push(`reference.yaml: ${e.id} points to unknown topic ${e.topic}`);
	}

	const topics = [];
	for (const tier of tiers) {
		for (const tid of tier.topics) {
			const lesson = lessons[tid];
			if (!lesson) {
				warnings.push(`tiers.yaml: topic ${tid} has no lesson file in tier${tier.n}/ yet (skipped)`);
				continue;
			}
			if (lesson.tier !== tier.n) errors.push(`tiers.yaml: topic ${tid} listed in tier ${tier.n} but lesson says tier ${lesson.tier}`);
			const set = scenarioSets[tid];
			if (!set) warnings.push(`topic ${tid} has no scenarios yet`);
			topics.push({ id: tid, tier: tier.n, lesson, scenarios: set ? set.scenarios : [], scenarioFile: set?.file });
		}
	}
	for (const lid of Object.keys(lessons)) {
		if (!topics.find((t) => t.id === lid)) warnings.push(`lesson ${lid} is not listed in tiers.yaml (hidden)`);
	}
	for (const sid of Object.keys(scenarioSets)) {
		if (!lessons[sid]) errors.push(`${scenarioSets[sid].file}: topic ${sid} has no lesson`);
	}

	const seen = new Set();
	for (const t of topics) {
		for (const s of t.scenarios) {
			const where = `${t.scenarioFile} [${s.id}]`;
			if (seen.has(s.id)) errors.push(`${where}: duplicate scenario id`);
			seen.add(s.id);
			for (const r of s.refs) if (!refIds.has(r)) errors.push(`${where}: unknown reference id ${r}`);
			if (s.type === 'single') {
				const n = s.options.filter((o) => o.correct).length;
				if (n !== 1) errors.push(`${where}: single-choice needs exactly 1 correct option (has ${n})`);
			}
			if (s.type === 'multi' || s.type === 'single') {
				const ids = s.options.map((o) => o.id);
				if (new Set(ids).size !== ids.length) errors.push(`${where}: duplicate option ids`);
				if (s.type === 'multi' && !s.options.some((o) => o.correct)) errors.push(`${where}: multi needs at least 1 correct option`);
			}
			if (s.type === 'turn') {
				const all = s.slots.flatMap((sl) => sl.options.map((o) => o.id));
				if (new Set(all).size !== all.length) errors.push(`${where}: option ids must be unique across slots`);
				for (const sl of s.slots) if (!sl.options.some((o) => o.legal)) errors.push(`${where}: slot "${sl.name}" has no legal option`);
				for (const c of s.conflicts) for (const o of c.options) if (!all.includes(o)) errors.push(`${where}: conflict uses unknown option ${o}`);
			}
		}
	}

	const content = {
		tiers: tiers.map((t) => ({ ...t, topics: t.topics.filter((x) => lessons[x]) })),
		topics: Object.fromEntries(topics.map((t) => [t.id, t])),
		reference
	};
	return { content: errors.length ? null : content, errors, warnings };
}
