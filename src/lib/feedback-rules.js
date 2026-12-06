// Table Ready — shared rules for problem reports and content requests (pure; used by server and UI)
// Version: 0.1.0 | Updated: 2026-12-06 11:00 EST

export const REPORT_KINDS = ['lesson', 'scenario', 'page'];

export const REPORT_CATEGORIES = [
	{ id: 'mistake', label: 'A rule looks wrong' },
	{ id: 'unclear', label: "It's confusing or unclear" },
	{ id: 'typo', label: 'Typo or wording' },
	{ id: 'other', label: 'Something else' }
];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'];

export const REQUEST_STATUSES = [
	{ id: 'open', label: 'Open' },
	{ id: 'planned', label: 'Planned' },
	{ id: 'done', label: 'Done' },
	{ id: 'declined', label: 'Declined' },
	{ id: 'hidden', label: 'Hidden' } // admin-only: removed from the public list
];
/** Statuses people can still vote on. */
export const VOTABLE = ['open', 'planned'];

export const LIMITS = { reportMin: 10, reportMax: 2000, titleMin: 5, titleMax: 120, detailsMax: 1000, noteMax: 500 };

const clean = (v) =>
	String(v ?? '')
		.replace(/\r\n?/g, '\n')
		// strip control characters except newline and tab
		// eslint-disable-next-line no-control-regex
		.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
		.trim();

const PAGE_PATH = /^\/[A-Za-z0-9/_\-.]{0,199}$/;

/**
 * Validate a problem report. `exists(kind, id)` says whether a lesson/scenario id is real.
 * @returns {{ ok: true, value: object } | { ok: false, error: string }}
 */
export function validateReport(input, exists = () => true) {
	const kind = String(input?.kind ?? '');
	const targetId = String(input?.targetId ?? '');
	const category = String(input?.category ?? '');
	const message = clean(input?.message);
	if (!REPORT_KINDS.includes(kind)) return { ok: false, error: 'Unknown item type.' };
	if (kind === 'page') {
		// No '//' (protocol-relative links to other sites) or '..': the admin page links to this path.
		if (!PAGE_PATH.test(targetId) || targetId.includes('..') || targetId.includes('//')) return { ok: false, error: 'Unknown page.' };
	} else if (!/^[a-z0-9-]{1,80}$/.test(targetId) || !exists(kind, targetId)) {
		return { ok: false, error: `Unknown ${kind}.` };
	}
	if (!REPORT_CATEGORIES.some((c) => c.id === category)) return { ok: false, error: 'Pick what kind of problem it is.' };
	if (message.length < LIMITS.reportMin) return { ok: false, error: `Please describe the problem in at least ${LIMITS.reportMin} characters.` };
	if (message.length > LIMITS.reportMax) return { ok: false, error: `Please keep it under ${LIMITS.reportMax} characters.` };
	return { ok: true, value: { kind, targetId, category, message } };
}

/** Validate a new content request. */
export function validateRequest(input) {
	const title = clean(input?.title).replace(/\s+/g, ' ');
	const details = clean(input?.details);
	if (title.length < LIMITS.titleMin) return { ok: false, error: `Give your request a title of at least ${LIMITS.titleMin} characters.` };
	if (title.length > LIMITS.titleMax) return { ok: false, error: `Keep the title under ${LIMITS.titleMax} characters.` };
	if (details.length > LIMITS.detailsMax) return { ok: false, error: `Keep the details under ${LIMITS.detailsMax} characters.` };
	return { ok: true, value: { title, details } };
}

export const cleanNote = (v) => clean(v).slice(0, LIMITS.noteMax);
