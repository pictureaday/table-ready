// Table Ready — scenario grading, progress merge and content validity tests
// Version: 0.1.0 | Updated: 2026-12-05 18:30 EST
import { describe, it, expect } from 'vitest';
import { grade, isAnswerReady } from '../src/lib/grading.js';
import { mergeRecord } from '../src/lib/progress-merge.js';
import { loadContent } from '../src/lib/content/schema.js';

const { content, errors } = await loadContent('content');

describe('content', () => {
	it('validates with no errors', () => expect(errors).toEqual([]));
	it('every turn scenario has at least one fully legal combination', () => {
		for (const t of Object.values(content.topics)) {
			for (const s of t.scenarios.filter((x) => x.type === 'turn')) {
				const combos = s.slots.reduce((acc, sl) => acc.flatMap((c) => sl.options.filter((o) => o.legal).map((o) => ({ ...c, [sl.name]: o.id }))), [{}]);
				expect(combos.some((c) => grade(s, c).correct), s.id).toBe(true);
			}
		}
	});
});

describe('grading', () => {
	const spell = content.topics.spellcasting.scenarios.find((s) => s.id === 'spell-one-slot');
	it('flags a two-slot turn as a conflict', () => {
		const r = grade(spell, { 'Bonus Action': 'b-leveled', Action: 'a-leveled' });
		expect(r.correct).toBe(false);
		expect(r.conflicts).toHaveLength(1);
	});
	it('accepts leveled spell + cantrip', () => {
		expect(grade(spell, { 'Bonus Action': 'b-leveled', Action: 'a-cantrip' }).correct).toBe(true);
	});
	it('needs every slot answered', () => {
		expect(isAnswerReady(spell, { Action: 'a-cantrip' })).toBe(false);
	});
	const multi = content.topics.conditions.scenarios.find((s) => s.id === 'cond-grappled-attack');
	it('multi requires exactly the correct set', () => {
		expect(grade(multi, ['speed0']).correct).toBe(false);
		expect(grade(multi, ['speed0', 'cultist-dis']).correct).toBe(true);
		expect(grade(multi, ['speed0', 'cultist-dis', 'ogre-dis']).correct).toBe(false);
	});
});

describe('progress merge', () => {
	it('keeps the larger counts and completion', () => {
		const m = mergeRecord(
			{ attempts: 3, correctCount: 1, lastCorrect: false, completed: true, updatedAt: '2026-01-01T00:00:00Z' },
			{ attempts: 1, correctCount: 1, lastCorrect: true, completed: false, updatedAt: '2026-02-01T00:00:00Z' }
		);
		expect(m).toMatchObject({ attempts: 3, correctCount: 1, completed: true, lastCorrect: true });
	});
	it('sanitizes junk input', () => {
		const m = mergeRecord(null, { attempts: 'lots', correctCount: -5, completed: 'yes', updatedAt: 'nope' });
		expect(m).toMatchObject({ attempts: 0, correctCount: 0, completed: true });
	});
});
