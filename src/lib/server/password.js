// Table Ready — password hashing and password policy
// Version: 0.1.1 | Updated: 2026-12-05 18:30 EST
//
// Passwords are hashed with Argon2id (memory-hard, OWASP-recommended parameters) using a
// unique random salt per password plus a server-side secret "pepper" from PASSWORD_PEPPER.
// A stolen database alone is therefore not enough to even begin guessing passwords.
import { hash, verify, Algorithm } from '@node-rs/argon2';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { config } from './config.js';

const ARGON = {
	algorithm: Algorithm.Argon2id,
	memoryCost: 19456, // 19 MiB
	timeCost: 2,
	parallelism: 1,
	outputLen: 32
};

const secret = () => Buffer.from(config.pepper, 'utf8');

export async function hashPassword(password) {
	return hash(password, { ...ARGON, secret: secret() });
}

export async function verifyPassword(stored, password) {
	try {
		return await verify(stored, password, { secret: secret() });
	} catch {
		return false;
	}
}

// A precomputed hash used to keep "unknown email" logins as slow as real ones (no user enumeration by timing).
let dummyHash;
export async function burnTime(password) {
	dummyHash ??= await hashPassword('timing-equalizer-not-a-real-password');
	await verifyPassword(dummyHash, password);
}

// --- Policy -----------------------------------------------------------------

let common;
function commonPasswords() {
	if (common) return common;
	const candidates = [
		path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'common-passwords.txt'),
		path.resolve('src/lib/server/data/common-passwords.txt')
	];
	for (const p of candidates) {
		try {
			common = new Set(readFileSync(p, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean));
			return common;
		} catch {}
	}
	common = new Set();
	return common;
}

export const MIN_LENGTH = 12;
export const MAX_LENGTH = 128;

/** Have I Been Pwned range API (k-anonymity: only the first 5 hex chars of the SHA-1 leave the server). */
async function pwnedCount(password) {
	const sha1 = createHash('sha1').update(password).digest('hex').toUpperCase();
	const prefix = sha1.slice(0, 5);
	const suffix = sha1.slice(5);
	const ctrl = new AbortController();
	const t = setTimeout(() => ctrl.abort(), 2500);
	try {
		const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
			headers: { 'Add-Padding': 'true' },
			signal: ctrl.signal
		});
		if (!res.ok) return 0;
		for (const line of (await res.text()).split('\n')) {
			const [s, n] = line.trim().split(':');
			if (s === suffix) return Number(n) || 0;
		}
		return 0;
	} catch {
		return 0; // fail open: an unreachable API should not block sign-up
	} finally {
		clearTimeout(t);
	}
}

/** Returns an error message, or null if the password is acceptable. */
export async function checkPasswordPolicy(password, email = '') {
	if (typeof password !== 'string' || password.length < MIN_LENGTH)
		return `Use at least ${MIN_LENGTH} characters. A short phrase of random words works well.`;
	if (password.length > MAX_LENGTH) return `Use at most ${MAX_LENGTH} characters.`;
	const lower = password.toLowerCase();
	const list = commonPasswords();
	// Catch common words padded to length: "password1234", "!!dragon2024!!", "letmeinletmein".
	const core = lower.replace(/^[\d\W_]+|[\d\W_]+$/g, '');
	const half = lower.length % 2 === 0 && lower.slice(0, lower.length / 2) === lower.slice(lower.length / 2) ? lower.slice(0, lower.length / 2) : '';
	if (list.has(lower) || (core.length >= 3 && list.has(core)) || (half && list.has(half)) || /^\d+$/.test(password))
		return 'That password is too common. Please choose another.';
	const local = String(email).split('@')[0].toLowerCase();
	if (local.length >= 4 && lower.includes(local)) return 'Your password should not contain your email name.';
	if (new Set(password).size < 5) return 'That password is too repetitive.';
	if (config.hibpCheck && (await pwnedCount(password)) > 0)
		return 'That password has appeared in a known data breach. Please choose another.';
	return null;
}
