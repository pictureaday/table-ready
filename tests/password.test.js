// Table Ready — password policy and hashing tests
// Version: 0.1.0 | Updated: 2026-12-05 18:30 EST
import { describe, it, expect, beforeAll } from 'vitest';

beforeAll(() => {
	process.env.PASSWORD_PEPPER = 'unit-test-pepper-0123456789abcdefghijklmnop';
	process.env.HIBP_CHECK = 'false';
});

describe('password policy', async () => {
	const { checkPasswordPolicy } = await import('../src/lib/server/password.js');
	it.each(['password1234', 'password', '!!dragon2024!!', 'letmeinletmein', '123456789012345', 'aaaaaaaaaaaaaa'])('rejects %s', async (pw) => {
		expect(await checkPasswordPolicy(pw, 'someone@example.com')).not.toBeNull();
	});
	it('rejects passwords containing the email name', async () => {
		expect(await checkPasswordPolicy('gandalfthegrey99', 'gandalf@example.com')).toMatch(/email/);
	});
	it('accepts a passphrase', async () => {
		expect(await checkPasswordPolicy('copper lantern drifting owl', 'someone@example.com')).toBeNull();
	});
});

describe('hashing', async () => {
	const { hashPassword, verifyPassword } = await import('../src/lib/server/password.js');
	const { config } = await import('../src/lib/server/config.js');
	it('uses Argon2id with a unique salt and verifies', async () => {
		const a = await hashPassword('copper lantern drifting owl');
		const b = await hashPassword('copper lantern drifting owl');
		expect(a).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
		expect(a).not.toEqual(b);
		expect(await verifyPassword(a, 'copper lantern drifting owl')).toBe(true);
		expect(await verifyPassword(a, 'copper lantern drifting ow1')).toBe(false);
	});
	it('needs the pepper: the same hash fails with a different pepper', async () => {
		const h = await hashPassword('copper lantern drifting owl');
		const saved = config.pepper;
		config.pepper = 'a-totally-different-pepper-value-0123456789';
		expect(await verifyPassword(h, 'copper lantern drifting owl')).toBe(false);
		config.pepper = saved;
	});
});
