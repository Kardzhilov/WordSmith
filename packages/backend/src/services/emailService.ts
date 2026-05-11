import nodemailer, { type Transporter } from 'nodemailer';
import { getEnv } from '../config/env.js';
import { logger } from '../lib/logger.js';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;
  const env = getEnv();
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transporter;
}

interface SendArgs {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

async function sendMail(args: SendArgs) {
  const env = getEnv();
  try {
    const info = await getTransporter().sendMail({ from: env.SMTP_FROM, ...args });
    logger.info({ to: args.to, subject: args.subject, messageId: info.messageId }, 'Mail sent');
  } catch (err) {
    logger.error({ err, to: args.to, subject: args.subject }, 'Mail send failed');
    throw err;
  }
}

export function sendVerificationEmail(to: string, token: string, displayName: string): Promise<void> {
  const link = `${getEnv().FRONTEND_ORIGIN}/account/verify?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: 'Verify your WordSmith account',
    text: `Hi ${displayName},\n\nVerify your email by visiting:\n${link}\n\nThe link expires in 24 hours.`,
    html: `<p>Hi ${escapeHtml(displayName)},</p><p>Verify your email:</p><p><a href="${link}">${link}</a></p><p>The link expires in 24 hours.</p>`,
  });
}

export function sendPasswordResetEmail(to: string, token: string, displayName: string): Promise<void> {
  const link = `${getEnv().FRONTEND_ORIGIN}/account/reset?token=${encodeURIComponent(token)}`;
  return sendMail({
    to,
    subject: 'Reset your WordSmith password',
    text: `Hi ${displayName},\n\nReset your password:\n${link}\n\nThe link expires in 1 hour. If you didn't request this, ignore this message.`,
    html: `<p>Hi ${escapeHtml(displayName)},</p><p>Reset your password:</p><p><a href="${link}">${link}</a></p><p>The link expires in 1 hour. If you didn't request this, ignore this message.</p>`,
  });
}

export function sendMigrationCompleteEmail(to: string, displayName: string, counts: {
  characters: number; monsters: number; parties: number;
}): Promise<void> {
  return sendMail({
    to,
    subject: 'WordSmith — Drive migration complete',
    text: `Hi ${displayName},\n\nYour Drive data has been imported:\n• Characters: ${counts.characters}\n• Monsters: ${counts.monsters}\n• Parties: ${counts.parties}\n\nYour Drive files have not been deleted.`,
    html: `<p>Hi ${escapeHtml(displayName)},</p><p>Your Drive data has been imported:</p><ul><li>Characters: ${counts.characters}</li><li>Monsters: ${counts.monsters}</li><li>Parties: ${counts.parties}</li></ul><p>Your Drive files have not been deleted.</p>`,
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
