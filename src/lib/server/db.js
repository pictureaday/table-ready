// Table Ready — Postgres connection and migration runner
// Version: 0.1.0 | Updated: 2026-12-05 14:20 EST
import postgres from 'postgres';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';

let _sql;
export function db() {
	if (!_sql) {
		_sql = postgres(config.databaseUrl, { max: 10, idle_timeout: 30, onnotice: () => {} });
	}
	return _sql;
}

export async function closeDb() {
	if (_sql) await _sql.end({ timeout: 5 });
	_sql = undefined;
}

/** Apply any migrations/*.sql files that have not run yet, in filename order. */
export async function migrate(dir = process.env.MIGRATIONS_DIR || 'migrations') {
	const sql = db();
	await sql`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
	// Serialize concurrent starts with an advisory lock.
	await sql.begin(async (tx) => {
		await tx`SELECT pg_advisory_xact_lock(727274)`;
		const done = new Set((await tx`SELECT name FROM schema_migrations`).map((r) => r.name));
		const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
		for (const f of files) {
			if (done.has(f)) continue;
			const text = await readFile(path.join(dir, f), 'utf8');
			await tx.unsafe(text);
			await tx`INSERT INTO schema_migrations (name) VALUES (${f})`;
			console.log(`[db] applied migration ${f}`);
		}
	});
}

/** Retry until Postgres accepts connections (it may still be starting in Docker). */
export async function waitForDb(tries = 30) {
	for (let i = 1; i <= tries; i++) {
		try {
			await db()`SELECT 1`;
			return;
		} catch (e) {
			if (i === tries) throw e;
			console.log(`[db] waiting for database (${i}/${tries})…`);
			await new Promise((r) => setTimeout(r, 2000));
		}
	}
}
