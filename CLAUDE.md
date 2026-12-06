# CLAUDE.md: Table Ready project handoff

<!-- Version: 0.3.1 | Updated: 2026-12-06 12:25 EST -->

This file brings a new Claude Code session up to speed on this project. It was written at the end of the chat where the app was planned and built. Read it fully before making changes.

## What this is

**Table Ready** is a web app that teaches players the fifth edition (**2024 rules / SRD 5.2**) tabletop RPG rules. Content is split into 4 tiers. Tier 1 is the absolute basics; tiers 2–4 are grouped by how often a rule comes up at the table:

- **Tier 1, First Steps:** how-play-works, dice-basics, character-sheet-basics, basic-ability-check, basic-attack-roll, basic-saving-throw, basic-combat-turn, basic-taking-damage (33 scenarios, ids prefixed `b-`). Added 2026-12-06 because the old Tier 1 was too advanced for the target audience. **Keep it complication-free:** plain rolls against a DC or AC, no Advantage, crits, Bonus Actions or conditions. Point forward to Tier 2 for those.
- **Tier 2, Every Session:** d20-tests, your-turn, actions, attacking, hit-points-and-dying, resting (30 scenarios).
- **Tier 3, Most Sessions:** conditions, movement-and-opportunity-attacks, grapple-and-shove, spellcasting, concentration, cover-and-ranged, two-weapon-fighting, weapon-mastery, heroic-inspiration (41 scenarios).
- **Tier 4, Rare but Real:** exhaustion, vision-and-light, initiative-and-surprise, falling-and-suffocating, underwater-and-mounted, exploration-extras (22 scenarios).

Tiers 2–4 were tiers 1–3 until 2026-12-06. Topic and scenario ids didn't change, so saved progress carried over. The tier list lives in `TIERS` in `src/lib/content/schema.js`.

There are 29 lessons, 126 scenarios and 96 reference entries in total. **All content is `status: draft`.** The owner is spot-checking it and changes items to `status: checked` as they go.

## Owner's decisions (follow these)

- **Audience:** brand-new and casual players. The content is the same for everyone; class-specific paths may come later.
- **Learning modes:** short lessons, scenario quizzes, interactive sims and a searchable reference.
- **Tiers:** all open from the start, with progress tracked.
- **Devices:** phone at the table and desktop for study, so the layout is responsive, with light and dark mode.
- **Scenario style:** one step. First describe what the player experiences (a short situation plus a character card), then ask what they do on their turn. **Never name specific spells.** Describe them generically ("a 1st-level Bonus Action spell"). Do cover casting rules: Concentration, a cantrip plus a leveled spell in one turn, and the one-spell-slot-per-turn rule.
- **Look:** a clean study tool with light fantasy flavor (parchment palette, Cinzel headings, original line-art SVGs). **Don't use the D&D name, logo or other Wizards of the Coast trademarks.** That's why the app is called "Table Ready". The SRD 5.2 CC-BY-4.0 credit is on `/about` and in the README.
- **Accounts:**
  - Email and password, with modern hashing so a leaked password table can't be cracked.
  - **Guest mode** stores progress in browser storage, with a clear warning that it doesn't follow you to other devices and is lost if browser data is cleared.
  - When a guest signs up or signs in, their guest progress merges into the account.
  - Registration is open to anyone.
- **SMTP:** the owner will set it up later, so the app must work fully without it. Admins reset passwords until then.
- **Hosting:** the owner's own **Docker Compose** stack behind **Nginx Proxy Manager**. Claude writes all the code and content, and the owner spot-checks it.
- **Standing preference:** every source file you create or modify must carry a **version and timestamp header**, for example `// Version: 0.1.1 | Updated: 2026-12-06 08:05 EST` (or `<!-- … -->` in Svelte, Markdown and HTML, and `#` in YAML, SQL and Dockerfiles). **Bump the version whenever you change a file.**

## Stack

- **SvelteKit 2.70 / Svelte 5 (runes), plain JavaScript**, with `adapter-node`. SvelteKit 3 was skipped on purpose because it came out after the original assistant's knowledge cutoff. Upgrade only deliberately.
- **Node 22**, **Postgres 16** using `postgres` (porsager) with raw SQL migrations in `migrations/`, applied automatically at startup under an advisory lock.
- `@node-rs/argon2`, `nodemailer`, `zod@3`, `yaml`, `marked`, and `@fontsource` (self-hosted fonts, no CDNs because of the strict CSP).
- Tests use `vitest` (27 unit tests in `tests/`).

## Layout

```
content/                      ← all learning content (files, never DB)
  tiers.yaml                  tier titles + topic order
  reference.yaml              quick-reference entries
  tierN/<topic>.md            lesson: frontmatter (id,title,tier,summary,status) + Markdown
  tierN/<topic>.scenarios.yaml
migrations/001_init.sql       users, sessions, auth_tokens, progress
migrations/002_feedback.sql   reports, content_requests, request_votes
scripts/content-check.js      validate content + review counts   (npm run content:check)
scripts/content-review.js     render content+answers to one HTML (npm run content:review -- --tier 1 | --drafts)
scripts/admin.js              list-users | reset-password EMAIL | delete-user EMAIL
src/hooks.server.js           init(): assertConfig, waitForDb, migrate, load content; handle(): client IP, session, /api origin check, security headers
src/lib/content/schema.js     zod schemas (strict) + loader + cross-checks (shared by app and scripts)
src/lib/grading.js            pure grading for single/multi/turn scenarios
src/lib/progress.svelte.js    client progress store ($state); guest=localStorage key tr_progress_v1
src/lib/progress-merge.js     merge rule (max counts, OR completed, newest lastCorrect)
src/lib/server/               config, db, password, auth (users/sessions/tokens), ratelimit, email, progress, content, forms
src/lib/components/           ScenarioPlayer, PracticeSession, GuestBanner, ProgressBar, Logo, TierArt
src/routes/                   / , tier/[n], tier/[n]/review, topic/[id], topic/[id]/practice, reference, sims/{dice,turn,death-saves,concentration},
                              account/{login,register,forgot,reset,verify}, account (settings), admin, admin/feedback, requests, about,
                              api/progress(+/merge), api/reports, healthz
Dockerfile, docker-compose.yml (single file; host port APP_PORT=3050, optional NPM-network lines commented), .env.example, README.md
```

## Content schema (enforced by zod `.strict()`, so unknown keys fail)

- Scenario fields: `id`, `status`, `title`, `situation`, optional `card` (a list of `{label, value}`), `prompt`, `type`, `takeaway`, and `refs` (reference ids).
- `type: single` has `options[]` (`{id, text, correct, why}`) with exactly one correct. `multi` needs at least one correct.
- `type: turn` has `slots[]` (`{name, options[{id, text, legal, why}]}`) and optional `conflicts[]` (`{options:[idA,idB], why}`). Use conflicts for options that are legal on their own but not together, like two spell slots in one turn.
- A unit test confirms every turn scenario has at least one fully legal combination.
- **YAML gotcha:** quote any flow-mapping value that contains a comma: `{ label: Class, value: "Fighter, level 1" }`.
- Content loads at runtime from `CONTENT_DIR`. Invalid content stops the app from starting, with errors that name the file and item. Always run `npm run content:check` after editing.

## Security design (keep these properties)

- **Passwords:**
  - Argon2id (m=19456, t=2, p=1) with a per-password salt and the `PASSWORD_PEPPER` secret. The app refuses to start if the pepper is shorter than 32 characters. Losing the pepper invalidates every password.
  - Minimum length is 12, maximum 128.
  - A bundled list of the 10,000 most common passwords is checked, including "padded" and doubled variants (for example `password1234`).
  - The password can't contain the email name.
  - An optional Have I Been Pwned k-anonymity check (`HIBP_CHECK`) fails open if the service is unreachable.
- **Sessions:** a 32-byte token in the `tr_session` cookie (`HttpOnly`, `SameSite=Lax`, and `Secure` when `ORIGIN` is https). Only its SHA-256 hash is stored. Expiry is sliding, set by `SESSION_DAYS`. A password change or reset deletes all sessions.
- **One-time tokens** (verify takes 48 hours, reset takes 1 hour) are stored hashed and work only once. The reset form gives the same response whether or not the account exists, and logins with unknown emails take as long as real ones.
- **Rate limits** are in memory (`ratelimit.js`) and assume **a single app container**. Use Redis or Postgres if you ever scale out.
- **Client IP** comes from `locals.ip`, set in hooks using `TRUST_PROXY_HOPS` (1 for NPM) from `X-Forwarded-For`, falling back to the socket address. **Don't use adapter-node's `ADDRESS_HEADER`.** It made requests without the header crash, which was a real bug that was fixed.
- **Cross-site requests:** SvelteKit's `checkOrigin` covers form actions. `/api/*` POSTs require an `Origin` header matching the site's own origin.
- **CSP** is in `svelte.config.js` (self-only, nonces for scripts, `unsafe-inline` for styles only), plus `X-Frame-Options`, `nosniff` and a referrer policy.
- **Admin access** comes from the `ADMIN_EMAILS` environment variable. `/admin` and `/admin/feedback` return 404 for anyone else. The Admin page offers temporary passwords, account deletion, a content-review table and a link to Feedback.
- **Feedback (added 2026-12-06):** rules live in `src/lib/feedback-rules.js` (pure, unit-tested) and queries in `src/lib/server/feedback.js`. Reports go through `POST /api/reports` (JSON, sign-in required, origin-checked). Requests and votes use form actions on `/requests`. Reports are private. The public requests list never includes author emails or hidden requests. Page-report paths are restricted to same-site paths with no `//` or `..`, because the admin page links to them. User text is always rendered as plain text, never `{@html}`.

## Implementation notes and gotchas

- `progress` is a module-level `$state`. **Only touch it in the browser**: `initProgress` runs in a root-layout `$effect`. Mutating it during server rendering would leak one user's data to others. As a result, progress bars fill in after hydration.
- In Svelte 5, an input using `value={…}` gets reset when another field in the same template updates. Account forms use `let email = $derived(form?.email ?? '')` with `bind:value`. Keep that pattern for any new forms.
- The ScenarioPlayer shuffles options deterministically, seeded by scenario id, to avoid hydration mismatches.
- **Tier pages** collapse finished topics (100%) into a one-line `<details>` row and show a Resume button from `resumeTarget()` in `progress.svelte.js`. Both appear only after hydration (`progress.ready`). Resume goes to the first unfinished topic's lesson, or to `/topic/<id>/practice?resume`. With `?resume`, the practice page takes a **one-time snapshot** of the unanswered scenarios. Don't make that list reactive: it would shrink as you answer and restart the session.
- `src/lib/server/*` reads `process.env`, not `$env`, so `scripts/*.js` can import it inside the container.
- `.dockerignore` excludes only `content-review.html`, not `*.html`, because `src/app.html` is needed.

## How it was verified

- Built and run against a real Postgres 16, as a non-root user, using the same file layout as the Docker image.
- Playwright end-to-end tests at phone and desktop sizes, in light and dark mode. They covered: guest progress, guest-to-account merge, cookie flags, a cross-origin `/api` POST returning 403, rate limiting, sign-in and sign-out, admin temporary passwords, a two-spell-slot conflict, the sims, and the full SMTP flow (verify, reset, reused token rejected) against a local mail catcher.
- `svelte-check` reports 0 errors and 0 warnings, `vitest` passes 27/27, and `docker compose config` validates.
- The feedback feature (2026-12-06) was tested end to end against a throwaway stack: curl checks of auth, origin checks, validation, votes, admin statuses and account deletion, plus Playwright at desktop/light and phone/dark.
- **Not verified:** an actual `docker compose build`, because the original workspace couldn't reach Docker Hub. Run it first.

## Open items and good next steps

1. **First, build and run on the target:** `cp .env.example .env`, fill in `ORIGIN`, `POSTGRES_PASSWORD` (hex), `PASSWORD_PEPPER` and `ADMIN_EMAILS`, then `docker compose up -d --build`. Fix anything the real image build turns up.
2. **Rules to double-check against the 2024 PHB/SRD 5.2**, where the author was least certain:
   - Underwater melee: the exception for Piercing weapons.
   - Suffocation: gaining Exhaustion at the end of each turn.
   - Travel pace effects and speeds.
   - Crafting time: 1 day per 10 GP.
   - Resuming an interrupted Long Rest (+1 hour).
   - Stabilizing with the Help action.
   - Not stating Speed effects for Stunned.
3. **Ideas the owner mentioned or deferred:** class-specific paths, a grid-map combat sim, and SMTP once it's set up.
4. **Possible polish:** spaced-repetition review of missed scenarios, moving rate limits to Postgres, letting users see the status of their own reports, and emailing admins about new reports now that SMTP works.

## Working with the owner

- Ask before big, hard-to-reverse changes. Otherwise, make reasonable calls and explain them briefly.
- Run `npm run content:check`, `npm test` and `npm run check` before calling work done.
- Commit or push only when asked.
