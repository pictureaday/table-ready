// Table Ready — users, sessions and one-time tokens
// Version: 0.1.0 | Updated: 2026-12-05 14:25 EST
import { randomBytes, createHash } from 'node:crypto';
import { db } from './db.js';
import { config, secureCookies, isAdminEmail } from './config.js';
import { hashPassword, verifyPassword, burnTime } from './password.js';

export const SESSION_COOKIE = 'tr_session';

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

export const normalizeEmail = (e) => String(e || '').trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;

function publicUser(row) {
	return {
		id: row.id,
		email: row.email,
		emailVerified: row.email_verified,
		isAdmin: isAdminEmail(row.email)
	};
}

// --- Users --------------------------------------------------------------------

export async function findUserByEmail(email) {
	const [u] = await db()`SELECT * FROM users WHERE email = ${normalizeEmail(email)}`;
	return u || null;
}

export async function createUser(email, password) {
	const hashed = await hashPassword(password);
	const [u] = await db()`
		INSERT INTO users (email, password_hash) VALUES (${normalizeEmail(email)}, ${hashed})
		ON CONFLICT (email) DO NOTHING RETURNING *`;
	return u || null; // null => email already registered
}

/** Returns the user row on success, null otherwise. Constant-ish time whether or not the email exists. */
export async function authenticate(email, password) {
	const u = await findUserByEmail(email);
	if (!u) {
		await burnTime(password);
		return null;
	}
	if (!(await verifyPassword(u.password_hash, password))) return null;
	await db()`UPDATE users SET last_login_at = now() WHERE id = ${u.id}`;
	return u;
}

export async function setPassword(userId, password) {
	const hashed = await hashPassword(password);
	await db()`UPDATE users SET password_hash = ${hashed} WHERE id = ${userId}`;
	await db()`DELETE FROM sessions WHERE user_id = ${userId}`; // sign out everywhere
}

export async function deleteUser(userId) {
	await db()`DELETE FROM users WHERE id = ${userId}`;
}

// --- Sessions -----------------------------------------------------------------

export async function createSession(userId) {
	const token = newToken();
	const expires = new Date(Date.now() + config.sessionDays * 86400_000);
	await db()`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (${sha256(token)}, ${userId}, ${expires})`;
	return { token, expires };
}

/** Look up a session; slides the expiry forward when it is past the halfway point. */
export async function validateSession(token) {
	if (!token || token.length > 100) return null;
	const h = sha256(token);
	const [row] = await db()`
		SELECT s.expires_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ${h}`;
	if (!row) return null;
	const now = Date.now();
	if (row.expires_at.getTime() <= now) {
		await db()`DELETE FROM sessions WHERE token_hash = ${h}`;
		return null;
	}
	let expires = row.expires_at;
	const full = config.sessionDays * 86400_000;
	if (expires.getTime() - now < full / 2) {
		expires = new Date(now + full);
		await db()`UPDATE sessions SET expires_at = ${expires} WHERE token_hash = ${h}`;
	}
	return { user: publicUser(row), expires };
}

export async function deleteSession(token) {
	if (token) await db()`DELETE FROM sessions WHERE token_hash = ${sha256(token)}`;
}

export function setSessionCookie(cookies, token, expires) {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: secureCookies(),
		expires
	});
}

export function clearSessionCookie(cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/', secure: secureCookies() });
}

export async function purgeExpired() {
	await db()`DELETE FROM sessions WHERE expires_at < now()`;
	await db()`DELETE FROM auth_tokens WHERE expires_at < now() - interval '7 days'`;
}

// --- One-time tokens (verify email / reset password) -------------------------------

export async function createAuthToken(userId, kind, ttlMinutes) {
	const token = newToken();
	const expires = new Date(Date.now() + ttlMinutes * 60_000);
	// Only one live token of each kind per user.
	await db()`DELETE FROM auth_tokens WHERE user_id = ${userId} AND kind = ${kind}`;
	await db()`INSERT INTO auth_tokens (token_hash, user_id, kind, expires_at) VALUES (${sha256(token)}, ${userId}, ${kind}, ${expires})`;
	return token;
}

/** Marks the token used and returns the user id, or null if invalid/expired/used. */
export async function consumeAuthToken(token, kind) {
	if (!token || token.length > 100) return null;
	const [row] = await db()`
		UPDATE auth_tokens SET used_at = now()
		WHERE token_hash = ${sha256(token)} AND kind = ${kind} AND used_at IS NULL AND expires_at > now()
		RETURNING user_id`;
	return row ? row.user_id : null;
}

export { publicUser, newToken };
