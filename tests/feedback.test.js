// Table Ready — problem report and content request validation tests
// Version: 0.1.0 | Updated: 2026-12-06 11:25 EST
import { describe, it, expect } from 'vitest';
import { validateReport, validateRequest, cleanNote } from '../src/lib/feedback-rules.js';

const exists = (kind, id) => (kind === 'lesson' ? id === 'dice-basics' : id === 'b-dice-1d8');
const ok = { kind: 'scenario', targetId: 'b-dice-1d8', category: 'mistake', message: 'The answer explanation looks wrong.' };

describe('validateReport', () => {
	it('accepts a valid scenario report', () => expect(validateReport(ok, exists).ok).toBe(true));
	it('accepts a valid lesson report', () => expect(validateReport({ ...ok, kind: 'lesson', targetId: 'dice-basics' }, exists).ok).toBe(true));
	it('rejects unknown lessons and scenarios', () => {
		expect(validateReport({ ...ok, targetId: 'nope' }, exists).ok).toBe(false);
		expect(validateReport({ ...ok, kind: 'lesson', targetId: 'b-dice-1d8' }, exists).ok).toBe(false);
	});
	it('accepts site paths and rejects anything else as a page', () => {
		expect(validateReport({ ...ok, kind: 'page', targetId: '/sims/dice' }, exists).ok).toBe(true);
		for (const bad of ['https://evil.example', '//evil.example', '/a/../b', 'sims', '/x?y=<script>', '/' + 'a'.repeat(300)])
			expect(validateReport({ ...ok, kind: 'page', targetId: bad }, exists).ok, bad).toBe(false);
	});
	it('rejects unknown kinds and categories', () => {
		expect(validateReport({ ...ok, kind: 'user' }, exists).ok).toBe(false);
		expect(validateReport({ ...ok, category: 'spam' }, exists).ok).toBe(false);
	});
	it('enforces message length after trimming and strips control characters', () => {
		expect(validateReport({ ...ok, message: '   too short   ' }, exists).ok).toBe(false); // 9 characters once trimmed
		expect(validateReport({ ...ok, message: '\u0000'.repeat(20) + 'short' }, exists).ok).toBe(false);
		expect(validateReport({ ...ok, message: 'x'.repeat(2001) }, exists).ok).toBe(false);
		expect(validateReport({ ...ok, message: 'Line one\r\nline two' }, exists).value.message).toBe('Line one\nline two');
	});
});

describe('validateRequest', () => {
	it('accepts a title with optional details and collapses title whitespace', () => {
		const v = validateRequest({ title: '  Mounted   combat\nlesson ', details: '' });
		expect(v).toEqual({ ok: true, value: { title: 'Mounted combat lesson', details: '' } });
	});
	it('rejects short or long titles and long details', () => {
		expect(validateRequest({ title: 'abc' }).ok).toBe(false);
		expect(validateRequest({ title: 'x'.repeat(121) }).ok).toBe(false);
		expect(validateRequest({ title: 'Valid title', details: 'x'.repeat(1001) }).ok).toBe(false);
	});
	it('cleanNote trims and caps admin notes', () => expect(cleanNote(' hi\u0007 ').length).toBe(2));
});
