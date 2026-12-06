// Table Ready — reading and writing a signed-in user's progress
// Version: 0.1.0 | Updated: 2026-12-05 14:25 EST
import { db } from './db.js';
import { mergeRecord } from '../progress-merge.js';

const ITEM_RE = /^(lesson|scenario):[a-z0-9-]{1,80}$/;
export const validItemId = (id) => typeof id === 'string' && ITEM_RE.test(id);

export async function getProgress(userId) {
	const rows = await db()`SELECT * FROM progress WHERE user_id = ${userId}`;
	const out = {};
	for (const r of rows) {
		out[r.item_id] = {
			attempts: r.attempts,
			correctCount: r.correct_count,
			lastCorrect: r.last_correct,
			completed: r.completed,
			updatedAt: r.updated_at.toISOString()
		};
	}
	return out;
}

/** Record one event: a lesson completed, or a scenario attempt (correct or not). */
export async function recordEvent(userId, itemId, correct) {
	if (itemId.startsWith('lesson:')) {
		await db()`
			INSERT INTO progress (user_id, item_id, completed) VALUES (${userId}, ${itemId}, true)
			ON CONFLICT (user_id, item_id) DO UPDATE SET completed = true, updated_at = now()`;
		return;
	}
	const c = Boolean(correct);
	await db()`
		INSERT INTO progress (user_id, item_id, attempts, correct_count, last_correct, completed)
		VALUES (${userId}, ${itemId}, 1, ${c ? 1 : 0}, ${c}, ${c})
		ON CONFLICT (user_id, item_id) DO UPDATE SET
			attempts = progress.attempts + 1,
			correct_count = progress.correct_count + ${c ? 1 : 0},
			last_correct = ${c},
			completed = progress.completed OR ${c},
			updated_at = now()`;
}

/** Fold a guest's browser-stored progress into the account. */
export async function mergeGuestProgress(userId, guest) {
	const existing = await getProgress(userId);
	const ids = Object.keys(guest).filter(validItemId).slice(0, 2000);
	await db().begin(async (tx) => {
		for (const id of ids) {
			const m = mergeRecord(existing[id], guest[id]);
			await tx`
				INSERT INTO progress (user_id, item_id, attempts, correct_count, last_correct, completed, updated_at)
				VALUES (${userId}, ${id}, ${m.attempts}, ${m.correctCount}, ${m.lastCorrect}, ${m.completed}, ${new Date(m.updatedAt)})
				ON CONFLICT (user_id, item_id) DO UPDATE SET
					attempts = EXCLUDED.attempts, correct_count = EXCLUDED.correct_count,
					last_correct = EXCLUDED.last_correct, completed = EXCLUDED.completed,
					updated_at = EXCLUDED.updated_at`;
		}
	});
}

export async function resetProgress(userId) {
	await db()`DELETE FROM progress WHERE user_id = ${userId}`;
}
