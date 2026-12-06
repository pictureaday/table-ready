// Table Ready — runtime configuration read from environment variables
// Version: 0.1.1 | Updated: 2026-12-06 08:50 EST
// Plain process.env (not $env) so the CLI scripts in /scripts can import server modules too.

function bool(v, dflt) {
	if (v === undefined || v === '') return dflt;
	return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
}

export const config = {
	databaseUrl: process.env.DATABASE_URL || 'postgres://tableready:tableready@localhost:5432/tableready',
	origin: process.env.ORIGIN || 'http://localhost:3000',
	pepper: process.env.PASSWORD_PEPPER || '',
	contentDir: process.env.CONTENT_DIR || 'content',
	allowRegistration: bool(process.env.ALLOW_REGISTRATION, true),
	hibpCheck: bool(process.env.HIBP_CHECK, true),
	adminEmails: (process.env.ADMIN_EMAILS || '')
		.split(',')
		.map((s) => s.trim().toLowerCase())
		.filter(Boolean),
	sessionDays: Number(process.env.SESSION_DAYS || 30),
	smtp: {
		host: process.env.SMTP_HOST || '',
		port: Number(process.env.SMTP_PORT || 587),
		secure: bool(process.env.SMTP_SECURE, false),
		// false = still encrypt, but accept a self-signed/unverifiable certificate (e.g. a LAN relay)
		tlsVerify: bool(process.env.SMTP_TLS_VERIFY, true),
		user: process.env.SMTP_USER || '',
		pass: process.env.SMTP_PASS || '',
		from: process.env.SMTP_FROM || ''
	}
};

export const smtpEnabled = () => Boolean(config.smtp.host && config.smtp.from);
export const secureCookies = () => config.origin.startsWith('https://');
export const isAdminEmail = (email) => config.adminEmails.includes(String(email).toLowerCase());

/** Fail fast on settings that would make the app insecure. */
export function assertConfig() {
	if (config.pepper.length < 32) {
		throw new Error(
			'PASSWORD_PEPPER must be set to a random string of at least 32 characters (e.g. `openssl rand -base64 48`).'
		);
	}
}
