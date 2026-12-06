-- Table Ready — feedback: problem reports, content requests and votes
-- Version: 0.1.0 | Updated: 2026-12-06 11:00 EST

-- A signed-in user's report of a mistake or concern on one lesson, scenario or page.
-- Private: only admins see these. Deleted along with the reporter's account.
CREATE TABLE reports (
	id           bigserial PRIMARY KEY,
	user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	target_kind  text NOT NULL CHECK (target_kind IN ('lesson', 'scenario', 'page')),
	target_id    text NOT NULL,                       -- lesson id, scenario id, or page path
	category     text NOT NULL CHECK (category IN ('mistake', 'unclear', 'typo', 'other')),
	message      text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000),
	status       text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
	admin_note   text,
	created_at   timestamptz NOT NULL DEFAULT now(),
	updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_status_idx ON reports(status, created_at DESC);
CREATE INDEX reports_target_idx ON reports(target_kind, target_id);

-- A public request for new content. Everyone can see these (except hidden ones) and signed-in users vote.
-- Kept if the author deletes their account (user_id becomes NULL) so other people's votes aren't lost.
CREATE TABLE content_requests (
	id           bigserial PRIMARY KEY,
	user_id      uuid REFERENCES users(id) ON DELETE SET NULL,
	title        text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
	details      text NOT NULL DEFAULT '' CHECK (char_length(details) <= 1000),
	status       text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'planned', 'done', 'declined', 'hidden')),
	admin_note   text,
	created_at   timestamptz NOT NULL DEFAULT now(),
	updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_requests_status_idx ON content_requests(status);

-- One vote per user per request.
CREATE TABLE request_votes (
	request_id  bigint NOT NULL REFERENCES content_requests(id) ON DELETE CASCADE,
	user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	created_at  timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (request_id, user_id)
);
CREATE INDEX request_votes_user_idx ON request_votes(user_id);
