# Table Ready

<!-- Version: 0.1.7 | Updated: 2026-12-06 12:50 EST -->

> 🤖 **Built with Claude.** This application, including its code and lesson content, was written with [Claude](https://claude.com/claude-code), Anthropic's AI assistant, and is reviewed by the project owner.

A web app that teaches players the fifth edition (2024) tabletop RPG rules in four tiers:

| Tier | Title | Topics | Scenarios |
|---|---|---|---|
| 1 | First Steps (absolute basics, no complications) | 8 | 33 |
| 2 | Every Session | 6 | 30 |
| 3 | Most Sessions | 9 | 41 |
| 4 | Rare but Real | 6 | 22 |

Every topic has a short **lesson** and **scenarios**. A scenario describes what's happening, shows a small character card, and then asks you what you do on your turn. There's also a searchable **quick reference** (96 entries) and four **sims**: a dice roller, a turn planner, death saves and a Concentration check.

People can use it as a **guest**, with progress kept in browser storage and a clear warning about what that means, or with an **account**, which syncs progress across devices. When a guest creates an account or signs in, their browser progress moves into the account.

Signed-in users can **report a problem** with any lesson, scenario or page. Reports are private, and admins triage them at **Admin → Feedback**. Anyone can browse the public **content requests** board at `/requests`. Signed-in users can suggest new content and vote on what they want next.

### How your password is protected

Many people reuse passwords across sites. So even for a small study app, the goal is that a stolen database never reveals anyone's password. Here's how:

- **Your password is never stored.** Table Ready keeps only a one-way *hash*: a scrambled fingerprint that can check a password but can't be turned back into it.
- **The hash is deliberately slow and memory-hungry.** It uses **Argon2id**, the algorithm recommended by OWASP and winner of the Password Hashing Competition, with OWASP's recommended settings (19 MiB of memory, 2 passes). A normal sign-in hardly notices, but an attacker trying billions of guesses on graphics cards or custom chips would be slowed to a crawl.
- **Every password gets its own random salt.** Two people with the same password end up with completely different hashes, so precomputed "rainbow tables" are useless. Each account would have to be attacked separately.
- **A secret "pepper" is mixed in.** A server-side key (`PASSWORD_PEPPER`) goes into every hash. It lives in the server's settings, not in the database. Someone who steals only the database can't even begin to test guesses without it.
- **Weak passwords are turned away.** Passwords need at least 12 characters and can't contain your email name. The 10,000 most common passwords are rejected, including padded and doubled versions like `password1234`. Optionally, passwords seen in known data breaches are rejected too, using Have I Been Pwned's k-anonymity check. Only the first 5 characters of a hash are sent, so your password never leaves the server.
- **Guessing online is slowed down too.** Sign-in attempts are rate-limited per network address and per account. A sign-in with an unknown email takes as long as one with a real email, so attackers can't use timing to find out who has an account.
- **Changing or resetting your password signs you out everywhere.** Any session someone else might have is ended.

The technical details are in [Security notes](#5-security-notes) below.

---

## 1. Run it with Docker Compose

```bash
cp .env.example .env
# Edit .env. At minimum set:
#   ORIGIN=https://your.domain              (exactly what people type in the browser)
#   POSTGRES_PASSWORD=$(openssl rand -hex 24)
#   PASSWORD_PEPPER=$(openssl rand -base64 48)
#   ADMIN_EMAILS=you@example.com
docker compose up -d --build
docker compose logs -f app      # look for "Listening on http://0.0.0.0:3000"
```

On first start the app creates its database tables automatically. Then sign up with the email you put in `ADMIN_EMAILS` to get the **Admin** page.

> ⚠️ **Back up `PASSWORD_PEPPER`.** It's mixed into every password hash. If it's lost or changed, nobody can sign in, and every user would need a temporary password from you.

## 2. Nginx Proxy Manager

There are two ways to connect it. Pick one.

Everything is in the single `docker-compose.yml`.

**A. Port on the host (default).** The compose file publishes `APP_PORT` (default 3050). In NPM, add a Proxy Host:

- Domain: your domain. Scheme: `http`. Forward host: this server's LAN IP. Forward port: `APP_PORT`.
- SSL tab: request a certificate, and turn on *Force SSL* and *HTTP/2*.
- If NPM runs on the same machine, firewall `APP_PORT` so only NPM can reach it.

**B. Shared Docker network (no host port).** If NPM runs in Docker on the same host, edit `docker-compose.yml` at the lines marked `NPM network`: delete the app's `ports` block, and uncomment `- proxy` under the app's networks plus the `proxy:` network at the bottom. Its name defaults to `proxymanager_nginx_network`. Set `NPM_NETWORK` in `.env` if yours differs (find it with `docker inspect <npm-container> --format '{{json .NetworkSettings.Networks}}'`). Then `docker compose up -d --build`.

In NPM, set the forward host to `table-ready` and the port to `3000`.

**Client IPs:** the app reads the real client IP from `X-Forwarded-For` for rate limiting. `TRUST_PROXY_HOPS=1` fits NPM on its own. Use `2` if something like Cloudflare sits in front of NPM.

## 3. Email (when you set up SMTP)

Leave `SMTP_HOST` empty until you're ready. Until then:

- Sign-up works without email verification.
- **Forgot password** tells people to contact the admin. You reset them from **Admin → Set a temporary password**, or from the command line:

```bash
docker compose exec app node scripts/admin.js reset-password someone@example.com
docker compose exec app node scripts/admin.js list-users
docker compose exec app node scripts/admin.js delete-user someone@example.com
```

When SMTP is ready, fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM`, then run `docker compose up -d`. If your relay uses a self-signed certificate (the app log shows `self-signed certificate`), also set `SMTP_TLS_VERIFY=false`. Verification emails and self-service password reset links (1 hour, single use) switch on automatically.

## 4. Spot-checking and editing content

All learning content lives in plain files in `content/`, never in the database:

```
content/
  tiers.yaml                      tier titles + topic order
  reference.yaml                  quick-reference entries
  tier1/<topic>.md                lesson (Markdown + front matter)
  tier1/<topic>.scenarios.yaml    scenarios for that topic
  tier2/…  tier3/…
```

Every lesson, scenario and reference entry has `status: draft`. After you've checked one, change it to `status: checked`. The Admin page shows review progress per topic.

Useful commands (run on a dev machine with Node 22, or inside the container with `docker compose exec app …`):

```bash
npm run content:check                       # validate everything and show review counts
npm run content:review -- --tier 1          # one HTML file with answers and explanations
npm run content:review -- --drafts          # only items still marked draft
```

Content is validated at startup. If a file has a mistake (bad YAML, a missing correct answer, a link to a reference entry that doesn't exist), the app refuses to start and the log names the file and item to fix.

To apply content edits, either rebuild (`docker compose up -d --build`) or uncomment the `./content:/app/content:ro` volume in `docker-compose.yml` and run `docker compose restart app` after each edit.

### Scenario types

- `single`: one correct option.
- `multi`: "choose all that apply."
- `turn`: the player builds a turn by picking one option in each slot (Movement, Action, Bonus Action…). Each option is marked `legal: true/false` with a `why`. `conflicts` lists pairs that are each legal alone but not together, like two spell slots in one turn.

Spells are described generically ("a 1st-level Bonus Action spell"), never by name, so the scenarios teach casting rules, not spell lists.

### Problem reports and content requests

- **Reports:** each lesson and scenario has a "Report a problem" link, and so does the footer of most other pages. Only signed-in users can send one. Reports are private, and **Admin → Feedback** lists them with a link to the item and the content file to edit. Mark each one resolved or dismissed, with an optional private note. A user's reports are deleted along with their account.
- **Requests:** `/requests` is public. Signed-in users suggest content (their name and email aren't shown) and vote (one vote per person, click again to remove it). The author's vote is added automatically. In **Admin → Feedback** you set a status: Open, Planned, Done, Declined, or Hidden (for spam or duplicates). You can also add a public note. Voting is only open on Open and Planned requests. If an author deletes their account, their request stays so other people's votes aren't lost.

## 5. Security notes

- **Passwords:** Argon2id (19 MiB memory, 2 passes), a unique random salt per password, plus a server-side pepper. A leaked database alone can't be used to test password guesses. Minimum length is 12. Common, padded-common and (with `HIBP_CHECK=true`) known-breached passwords are rejected. The breach check sends only the first 5 characters of a SHA-1 hash.
- **Sessions:** random 256-bit tokens in an `HttpOnly`, `SameSite=Lax` cookie, marked `Secure` whenever `ORIGIN` is https. Only a SHA-256 hash of each token is stored. Changing or resetting a password signs out every device.
- **Abuse protection:** rate limits on sign-in (per IP and per account), sign-up, password reset, progress saving, problem reports (20 per hour per user), content requests (5 per day per user) and votes. Sign-up also has a hidden spam trap field. Logins with unknown emails take as long as real ones, and the reset form gives the same answer either way.
- **Requests:** cross-site form and API posts are rejected. A strict Content Security Policy is applied (no third-party scripts, fonts or trackers), along with `X-Frame-Options: DENY`, `nosniff` and a strict referrer policy.
- Set `ALLOW_REGISTRATION=false` to close sign-ups.

## 6. Backups and updates

```bash
# Back up the database
docker compose exec db pg_dump -U tableready tableready > tableready-$(date +%F).sql
# Restore
cat backup.sql | docker compose exec -T db psql -U tableready tableready
# Update after pulling new code
docker compose up -d --build
```

Database changes (`migrations/*.sql`) apply automatically on startup.

## 7. Development

```bash
npm install
# needs a Postgres; DATABASE_URL, PASSWORD_PEPPER and ORIGIN in your shell
npm run dev        # http://localhost:5173
npm test           # unit tests: password policy/hashing, grading, content validity
npm run build && npm start
```

Stack: SvelteKit 2 (Svelte 5) on Node 22, Postgres 16, `postgres.js`, `@node-rs/argon2`, `nodemailer`, `zod` and `yaml`.

## Credits

This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Table Ready is compatible with fifth edition. It isn't affiliated with, endorsed, sponsored or approved by Wizards of the Coast. "Dungeons & Dragons" and "D&D" are trademarks of Wizards of the Coast, so they're deliberately not used in the app's name or branding.
