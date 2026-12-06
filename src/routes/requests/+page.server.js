// Table Ready — public content requests: anyone can read, signed-in users can add and vote
// Version: 0.1.0 | Updated: 2026-12-06 11:15 EST
import { fail, redirect } from '@sveltejs/kit';
import { validateRequest } from '$lib/feedback-rules.js';
import { listRequests, createRequest, toggleVote } from '$lib/server/feedback.js';
import { hit, LIMITS } from '$lib/server/ratelimit.js';
import { str, tooMany } from '$lib/server/forms.js';

export async function load({ locals, setHeaders }) {
	// The list shows which requests *you* voted for, so don't let anything cache it.
	setHeaders({ 'cache-control': 'private, no-store' });
	return { requests: await listRequests(locals.user?.id ?? null) };
}

const needUser = (locals) => {
	if (!locals.user) redirect(303, '/account/login?next=/requests');
	return locals.user;
};

export const actions = {
	create: async ({ locals, request }) => {
		const user = needUser(locals);
		const fd = await request.formData();
		const input = { title: str(fd, 'title', 400), details: str(fd, 'details', 4000) };
		const v = validateRequest(input);
		if (!v.ok) return fail(400, { ...input, error: v.error });
		const rl = hit(`request:${user.id}`, ...LIMITS.requestUser);
		if (!rl.ok) return tooMany(rl.retryAfterSec);
		await createRequest(user.id, v.value);
		return { created: true };
	},
	vote: async ({ locals, request }) => {
		const user = needUser(locals);
		const id = Number(str(await request.formData(), 'id', 20));
		if (!Number.isSafeInteger(id) || id < 1) return fail(400, { voteError: 'Unknown request.' });
		if (!hit(`vote:${user.id}`, ...LIMITS.voteUser).ok) return fail(429, { voteError: 'Slow down a little and try again.' });
		const r = await toggleVote(id, user.id);
		if (!r) return fail(400, { voteError: 'That request is closed for voting.' });
		return { voted: r.voted, id };
	}
};
