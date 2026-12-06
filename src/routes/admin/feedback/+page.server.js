// Table Ready — admin: triage problem reports and manage content requests
// Version: 0.1.0 | Updated: 2026-12-06 11:20 EST
import { error, fail } from '@sveltejs/kit';
import { REPORT_STATUSES, REQUEST_STATUSES, cleanNote } from '$lib/feedback-rules.js';
import { listReports, setReportStatus, listRequests, setRequestStatus } from '$lib/server/feedback.js';
import { str } from '$lib/server/forms.js';

function requireAdmin(locals) {
	if (!locals.user?.isAdmin) error(404, 'Not found');
}

const idOf = (fd) => {
	const id = Number(str(fd, 'id', 20));
	return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export async function load({ locals, url, setHeaders }) {
	requireAdmin(locals);
	setHeaders({ 'cache-control': 'no-store' });
	const status = REPORT_STATUSES.includes(url.searchParams.get('reports')) ? url.searchParams.get('reports') : 'open';
	return {
		reportStatus: status,
		reports: await listReports(status),
		requests: await listRequests(locals.user.id, { includeHidden: true })
	};
}

export const actions = {
	report: async ({ locals, request }) => {
		requireAdmin(locals);
		const fd = await request.formData();
		const id = idOf(fd);
		const status = str(fd, 'status', 20);
		if (!id || !REPORT_STATUSES.includes(status)) return fail(400, { error: 'Bad request.' });
		if (!(await setReportStatus(id, status, cleanNote(str(fd, 'note', 2000))))) return fail(404, { error: 'That report no longer exists.' });
		console.log(`[admin] ${locals.user.email} marked report ${id} ${status}`);
		return { saved: `Report #${id} marked ${status}.` };
	},
	request: async ({ locals, request }) => {
		requireAdmin(locals);
		const fd = await request.formData();
		const id = idOf(fd);
		const status = str(fd, 'status', 20);
		if (!id || !REQUEST_STATUSES.some((s) => s.id === status)) return fail(400, { error: 'Bad request.' });
		if (!(await setRequestStatus(id, status, cleanNote(str(fd, 'note', 2000))))) return fail(404, { error: 'That request no longer exists.' });
		console.log(`[admin] ${locals.user.email} set request ${id} to ${status}`);
		return { saved: `Request #${id} saved.` };
	}
};
