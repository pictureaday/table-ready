// Table Ready — admin: user help (temporary passwords, deletion) and content review status
// Version: 0.1.1 | Updated: 2026-12-06 11:20 EST
import { error, fail } from '@sveltejs/kit';
import { randomBytes } from 'node:crypto';
import { db } from '$lib/server/db.js';
import { findUserByEmail, setPassword, deleteUser, normalizeEmail } from '$lib/server/auth.js';
import { getContent } from '$lib/server/content.js';
import { smtpEnabled, config } from '$lib/server/config.js';
import { str } from '$lib/server/forms.js';
import { feedbackCounts } from '$lib/server/feedback.js';

function requireAdmin(locals) {
	if (!locals.user?.isAdmin) error(404, 'Not found');
}

export async function load({ locals, setHeaders }) {
	requireAdmin(locals);
	setHeaders({ 'cache-control': 'no-store' });
	const [{ users }] = await db()`SELECT count(*)::int AS users FROM users`;
	const [{ week }] = await db()`SELECT count(*)::int AS week FROM users WHERE last_login_at > now() - interval '7 days'`;
	const content = await getContent();
	const review = content.tiers.map((t) => ({
		n: t.n,
		title: t.title,
		topics: t.topics.map((id) => {
			const topic = content.topics[id];
			return {
				id,
				title: topic.lesson.title,
				lesson: topic.lesson.status,
				file: topic.lesson.file,
				scenarioFile: topic.scenarioFile,
				scenarios: topic.scenarios.length,
				checked: topic.scenarios.filter((s) => s.status === 'checked').length
			};
		})
	}));
	const refs = { total: content.reference.length, checked: content.reference.filter((r) => r.status === 'checked').length };
	return { users, week, review, refs, feedback: await feedbackCounts(), smtp: smtpEnabled(), registration: config.allowRegistration };
}

export const actions = {
	temppass: async ({ locals, request }) => {
		requireAdmin(locals);
		const email = normalizeEmail(str(await request.formData(), 'email', 254));
		const user = await findUserByEmail(email);
		if (!user) return fail(404, { email, error: 'No account with that email.' });
		const temp = randomBytes(12).toString('base64url'); // 16 chars, ~96 bits
		await setPassword(user.id, temp);
		console.log(`[admin] ${locals.user.email} set a temporary password for ${email}`);
		return { email, temp };
	},
	delete: async ({ locals, request }) => {
		requireAdmin(locals);
		const fd = await request.formData();
		const email = normalizeEmail(str(fd, 'email', 254));
		if (str(fd, 'confirm', 254) !== email) return fail(400, { email, error: 'Type the email again to confirm deletion.' });
		const user = await findUserByEmail(email);
		if (!user) return fail(404, { email, error: 'No account with that email.' });
		if (user.id === locals.user.id) return fail(400, { email, error: 'Delete your own account from the Account page.' });
		await deleteUser(user.id);
		console.log(`[admin] ${locals.user.email} deleted ${email}`);
		return { deleted: email };
	}
};
