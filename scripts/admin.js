#!/usr/bin/env node
// Table Ready — admin command line (run inside the app container)
// Version: 0.1.0 | Updated: 2026-12-05 17:40 EST
//
//   docker compose exec app node scripts/admin.js list-users
//   docker compose exec app node scripts/admin.js reset-password someone@example.com
//   docker compose exec app node scripts/admin.js delete-user someone@example.com
import { randomBytes } from 'node:crypto';
import { assertConfig } from '../src/lib/server/config.js';
import { db, closeDb } from '../src/lib/server/db.js';
import { findUserByEmail, setPassword, deleteUser } from '../src/lib/server/auth.js';

const [cmd, arg] = process.argv.slice(2);

async function main() {
	assertConfig();
	switch (cmd) {
		case 'list-users': {
			const rows = await db()`SELECT email, email_verified, created_at, last_login_at FROM users ORDER BY created_at`;
			for (const r of rows)
				console.log(`${r.email.padEnd(40)} ${r.email_verified ? 'verified  ' : 'unverified'} joined ${r.created_at.toISOString().slice(0, 10)} last login ${r.last_login_at ? r.last_login_at.toISOString().slice(0, 10) : 'never'}`);
			console.log(`${rows.length} account(s)`);
			break;
		}
		case 'reset-password': {
			const u = await findUserByEmail(arg);
			if (!u) throw new Error(`No account for ${arg}`);
			const temp = randomBytes(12).toString('base64url');
			await setPassword(u.id, temp);
			console.log(`Temporary password for ${u.email}: ${temp}\nThey've been signed out everywhere. Ask them to change it on their Account page.`);
			break;
		}
		case 'delete-user': {
			const u = await findUserByEmail(arg);
			if (!u) throw new Error(`No account for ${arg}`);
			await deleteUser(u.id);
			console.log(`Deleted ${u.email}`);
			break;
		}
		default:
			console.log('Usage: node scripts/admin.js <list-users | reset-password EMAIL | delete-user EMAIL>');
			process.exitCode = 1;
	}
}

main()
	.catch((e) => {
		console.error(e.message);
		process.exitCode = 1;
	})
	.finally(closeDb);
