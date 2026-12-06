// Table Ready — outgoing email (only active once SMTP_* settings are present)
// Version: 0.1.1 | Updated: 2026-12-06 08:50 EST
import nodemailer from 'nodemailer';
import { config, smtpEnabled } from './config.js';

let transport;
function getTransport() {
	if (!transport) {
		transport = nodemailer.createTransport({
			host: config.smtp.host,
			port: config.smtp.port,
			secure: config.smtp.secure,
			auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
			tls: { rejectUnauthorized: config.smtp.tlsVerify }
		});
	}
	return transport;
}

async function send(to, subject, text) {
	if (!smtpEnabled()) return false;
	try {
		await getTransport().sendMail({ from: config.smtp.from, to, subject, text });
		return true;
	} catch (e) {
		console.error('[email] send failed:', e.message);
		return false;
	}
}

export function sendVerifyEmail(to, token) {
	const link = `${config.origin}/account/verify?token=${encodeURIComponent(token)}`;
	return send(
		to,
		'Confirm your Table Ready email',
		`Welcome to Table Ready!\n\nConfirm your email address by opening this link (valid for 48 hours):\n\n${link}\n\nIf you didn't create an account, you can ignore this message.`
	);
}

export function sendResetEmail(to, token) {
	const link = `${config.origin}/account/reset?token=${encodeURIComponent(token)}`;
	return send(
		to,
		'Reset your Table Ready password',
		`Someone (hopefully you) asked to reset your Table Ready password.\n\nOpen this link within 1 hour to choose a new one:\n\n${link}\n\nIf you didn't ask for this, ignore this email; your password stays the same.`
	);
}
