-- Table Ready — initial schema
-- Version: 0.1.0 | Updated: 2026-12-05 14:15 EST

CREATE TABLE users (
	id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	email          text NOT NULL UNIQUE,              -- always stored lowercased
	password_hash  text NOT NULL,                     -- Argon2id PHC string (salted, peppered)
	email_verified boolean NOT NULL DEFAULT false,
	created_at     timestamptz NOT NULL DEFAULT now(),
	last_login_at  timestamptz
);

-- Only a SHA-256 hash of each session token is stored, so a database leak cannot be replayed as a login.
CREATE TABLE sessions (
	token_hash  text PRIMARY KEY,
	user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	created_at  timestamptz NOT NULL DEFAULT now(),
	expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

-- One-time tokens for email verification and password reset (hashed, single use).
CREATE TABLE auth_tokens (
	token_hash  text PRIMARY KEY,
	user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	kind        text NOT NULL CHECK (kind IN ('verify', 'reset')),
	expires_at  timestamptz NOT NULL,
	used_at     timestamptz
);
CREATE INDEX auth_tokens_user_idx ON auth_tokens(user_id);

-- Learning progress. item_id is "lesson:<id>" or "scenario:<id>".
CREATE TABLE progress (
	user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	item_id        text NOT NULL,
	attempts       integer NOT NULL DEFAULT 0,
	correct_count  integer NOT NULL DEFAULT 0,
	last_correct   boolean NOT NULL DEFAULT false,
	completed      boolean NOT NULL DEFAULT false,
	updated_at     timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (user_id, item_id)
);
