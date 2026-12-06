// Table Ready — client-side progress store (guest = browser storage, account = server)
// Version: 0.1.0 | Updated: 2026-12-05 16:35 EST
import { mergeRecord } from './progress-merge.js';

export const GUEST_KEY = 'tr_progress_v1';

export const progress = $state({ items: {}, signedIn: false, ready: false });

function readGuest() {
	try {
		const raw = localStorage.getItem(GUEST_KEY);
		const parsed = raw ? JSON.parse(raw) : null;
		return parsed && typeof parsed.items === 'object' ? parsed.items : {};
	} catch {
		return {};
	}
}

function writeGuest(items) {
	try {
		localStorage.setItem(GUEST_KEY, JSON.stringify({ v: 1, items }));
	} catch {
		/* storage full or blocked: progress just won't persist */
	}
}

/** Call from the root layout whenever the session changes. */
export function initProgress(user, serverItems) {
	progress.signedIn = Boolean(user);
	progress.items = user ? { ...(serverItems || {}) } : readGuest();
	progress.ready = true;
}

export function guestItemsForMerge() {
	const items = readGuest();
	return Object.keys(items).length ? items : null;
}

export function clearGuest() {
	try {
		localStorage.removeItem(GUEST_KEY);
	} catch {}
}

async function send(itemId, correct) {
	try {
		await fetch('/api/progress', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ itemId, correct })
		});
	} catch {
		/* offline: the local copy still updates for this visit */
	}
}

/** Record a lesson completion (correct ignored) or a scenario attempt. */
export function record(itemId, correct = true) {
	const now = new Date().toISOString();
	const prev = progress.items[itemId];
	let next;
	if (itemId.startsWith('lesson:')) {
		next = { attempts: prev?.attempts || 0, correctCount: prev?.correctCount || 0, lastCorrect: true, completed: true, updatedAt: now };
	} else {
		next = {
			attempts: (prev?.attempts || 0) + 1,
			correctCount: (prev?.correctCount || 0) + (correct ? 1 : 0),
			lastCorrect: Boolean(correct),
			completed: Boolean(prev?.completed || correct),
			updatedAt: now
		};
	}
	progress.items[itemId] = next;
	if (progress.signedIn) send(itemId, correct);
	else writeGuest({ ...progress.items });
}

// --- Derived helpers -------------------------------------------------------------

export const done = (id) => Boolean(progress.items[id]?.completed);

/** @param {{lessonId:string, scenarioIds:string[]}} topic */
export function topicStats(topic) {
	const lesson = done(`lesson:${topic.lessonId}`);
	const correct = topic.scenarioIds.filter((s) => done(`scenario:${s}`)).length;
	const total = topic.scenarioIds.length + 1;
	return { lesson, correct, scenarios: topic.scenarioIds.length, pct: Math.round(((correct + (lesson ? 1 : 0)) / total) * 100) };
}

export function tierStats(topics) {
	let have = 0;
	let total = 0;
	for (const t of topics) {
		total += t.scenarioIds.length + 1;
		have += (done(`lesson:${t.lessonId}`) ? 1 : 0) + t.scenarioIds.filter((s) => done(`scenario:${s}`)).length;
	}
	return { have, total, pct: total ? Math.round((have / total) * 100) : 0 };
}

export { mergeRecord };
