// Table Ready — scenario grading (pure functions, used in the browser and in tests)
// Version: 0.1.0 | Updated: 2026-12-05 14:30 EST

/**
 * @param {object} scenario
 * @param {string|string[]|Record<string,string>} answer
 *   single: option id; multi: array of option ids; turn: { [slotName]: optionId }
 * @returns {{ correct: boolean, picks: Array<{id:string, ok:boolean, why:string, text:string}>, missed: Array<object>, conflicts: Array<{why:string}> }}
 */
export function grade(scenario, answer) {
	if (scenario.type === 'single') {
		const pick = scenario.options.find((o) => o.id === answer);
		const right = scenario.options.find((o) => o.correct);
		return {
			correct: Boolean(pick && pick.correct),
			picks: pick ? [{ id: pick.id, ok: pick.correct, why: pick.why, text: pick.text }] : [],
			missed: pick && pick.correct ? [] : [right],
			conflicts: []
		};
	}
	if (scenario.type === 'multi') {
		const chosen = new Set(Array.isArray(answer) ? answer : []);
		const picks = scenario.options
			.filter((o) => chosen.has(o.id))
			.map((o) => ({ id: o.id, ok: o.correct, why: o.why, text: o.text }));
		const missed = scenario.options.filter((o) => o.correct && !chosen.has(o.id));
		return { correct: picks.every((p) => p.ok) && missed.length === 0, picks, missed, conflicts: [] };
	}
	// turn
	const sel = answer && typeof answer === 'object' ? answer : {};
	const picks = [];
	for (const slot of scenario.slots) {
		const o = slot.options.find((x) => x.id === sel[slot.name]);
		if (o) picks.push({ id: o.id, ok: o.legal, why: o.why, text: o.text, slot: slot.name });
	}
	const chosenIds = new Set(picks.map((p) => p.id));
	const conflicts = (scenario.conflicts || []).filter((c) => c.options.every((id) => chosenIds.has(id)));
	const complete = picks.length === scenario.slots.length;
	return { correct: complete && picks.every((p) => p.ok) && conflicts.length === 0, picks, missed: [], conflicts };
}

/** True when the answer has something selected for every required part. */
export function isAnswerReady(scenario, answer) {
	if (scenario.type === 'single') return Boolean(answer);
	if (scenario.type === 'multi') return Array.isArray(answer) && answer.length > 0;
	return scenario.slots.every((s) => answer && answer[s.name]);
}
