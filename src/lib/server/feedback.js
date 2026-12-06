// Table Ready — problem reports, content requests and votes (database access)
// Version: 0.1.0 | Updated: 2026-12-06 11:00 EST
import { db } from './db.js';
import { getContent } from './content.js';
import { VOTABLE } from '../feedback-rules.js';

// --- Content lookups ---------------------------------------------------------------

/** Map of scenario id -> { topicId, title } so reports can link back to the right place. */
async function scenarioIndex() {
	const content = await getContent();
	const idx = {};
	for (const t of Object.values(content.topics)) for (const s of t.scenarios) idx[s.id] = { topicId: t.id, title: s.title };
	return { content, idx };
}

/** Used by validateReport(): does this lesson or scenario exist? */
export async function contentExists() {
	const { content, idx } = await scenarioIndex();
	return (kind, id) => (kind === 'lesson' ? Boolean(content.topics[id]) : kind === 'scenario' ? Boolean(idx[id]) : true);
}

/** Human label + link for a report target. */
export async function describeTargets(rows) {
	const { content, idx } = await scenarioIndex();
	return rows.map((r) => {
		let label = r.target_id;
		let href = null;
		if (r.target_kind === 'lesson' && content.topics[r.target_id]) {
			const t = content.topics[r.target_id];
			label = `Lesson: ${t.lesson.title}`;
			href = `/topic/${r.target_id}`;
		} else if (r.target_kind === 'scenario' && idx[r.target_id]) {
			const s = idx[r.target_id];
			label = `Scenario: ${s.title} (${content.topics[s.topicId].lesson.title})`;
			href = `/topic/${s.topicId}/practice`;
		} else if (r.target_kind === 'page') {
			label = `Page: ${r.target_id}`;
			href = r.target_id;
		}
		const file = r.target_kind === 'scenario' && idx[r.target_id] ? content.topics[idx[r.target_id].topicId].scenarioFile : r.target_kind === 'lesson' ? content.topics[r.target_id]?.lesson.file : null;
		return { ...r, label, href, file };
	});
}

// --- Reports -----------------------------------------------------------------------

export async function createReport(userId, { kind, targetId, category, message }) {
	const [r] = await db()`
		INSERT INTO reports (user_id, target_kind, target_id, category, message)
		VALUES (${userId}, ${kind}, ${targetId}, ${category}, ${message})
		RETURNING id`;
	return r.id;
}

export async function listReports(status = 'open') {
	const rows = await db()`
		SELECT r.id, r.target_kind, r.target_id, r.category, r.message, r.status, r.admin_note, r.created_at, u.email
		FROM reports r JOIN users u ON u.id = r.user_id
		WHERE r.status = ${status}
		ORDER BY r.created_at ${status === 'open' ? db()`ASC` : db()`DESC`}
		LIMIT 200`;
	return describeTargets(rows);
}

export async function setReportStatus(id, status, note) {
	const r = await db()`UPDATE reports SET status = ${status}, admin_note = ${note || null}, updated_at = now() WHERE id = ${id}`;
	return r.count > 0;
}

// --- Content requests --------------------------------------------------------------

export async function createRequest(userId, { title, details }) {
	return db().begin(async (tx) => {
		const [r] = await tx`INSERT INTO content_requests (user_id, title, details) VALUES (${userId}, ${title}, ${details}) RETURNING id`;
		await tx`INSERT INTO request_votes (request_id, user_id) VALUES (${r.id}, ${userId})`; // authors back their own idea
		return r.id;
	});
}

/**
 * Requests with vote counts. `userId` (or null) marks which ones that user voted for.
 * Hidden requests are only included for admins.
 */
export async function listRequests(userId, { includeHidden = false } = {}) {
	const uid = userId ?? null;
	return db()`
		SELECT r.id, r.title, r.details, r.status, r.admin_note, r.created_at,
		       count(v.user_id)::int AS votes,
		       coalesce(bool_or(v.user_id = ${uid}::uuid), false) AS voted,
		       (r.user_id IS NOT NULL AND r.user_id = ${uid}::uuid) AS mine
		       ${includeHidden ? db()`, (SELECT email FROM users WHERE id = r.user_id) AS email` : db()``}
		FROM content_requests r
		LEFT JOIN request_votes v ON v.request_id = r.id
		WHERE ${includeHidden ? db()`true` : db()`r.status <> 'hidden'`}
		GROUP BY r.id
		ORDER BY (r.status IN ('open', 'planned')) DESC, count(v.user_id) DESC, r.created_at DESC
		LIMIT 300`;
}

/** Add or remove this user's vote. Returns the new state, or null if the request can't be voted on. */
export async function toggleVote(requestId, userId) {
	return db().begin(async (tx) => {
		const [r] = await tx`SELECT status FROM content_requests WHERE id = ${requestId} FOR UPDATE`;
		if (!r || !VOTABLE.includes(r.status)) return null;
		const del = await tx`DELETE FROM request_votes WHERE request_id = ${requestId} AND user_id = ${userId}`;
		if (del.count > 0) return { voted: false };
		await tx`INSERT INTO request_votes (request_id, user_id) VALUES (${requestId}, ${userId}) ON CONFLICT DO NOTHING`;
		return { voted: true };
	});
}

export async function setRequestStatus(id, status, note) {
	const r = await db()`UPDATE content_requests SET status = ${status}, admin_note = ${note || null}, updated_at = now() WHERE id = ${id}`;
	return r.count > 0;
}

// --- Admin summary -----------------------------------------------------------------

export async function feedbackCounts() {
	const [c] = await db()`
		SELECT (SELECT count(*)::int FROM reports WHERE status = 'open') AS open_reports,
		       (SELECT count(*)::int FROM content_requests WHERE status = 'open') AS open_requests`;
	return { openReports: c.open_reports, openRequests: c.open_requests };
}
