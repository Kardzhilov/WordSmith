import { describe, it, expect, vi, beforeEach } from 'vitest';

// Capture every call to the mocked transport's `sendMail`.
const sentMail = vi.fn(async (args: Record<string, unknown>) => ({
  messageId: `<${Math.random().toString(36).slice(2)}@test>`,
  args,
}));

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({ sendMail: sentMail })),
  },
}));

import nodemailer from 'nodemailer';
import { sendVerificationEmail, sendPasswordResetEmail } from './emailService.js';

beforeEach(() => {
  sentMail.mockClear();
  (nodemailer.createTransport as unknown as { mockClear: () => void }).mockClear();
});

describe('emailService.sendVerificationEmail', () => {
  it('sends to the given address with the verification subject', async () => {
    await sendVerificationEmail('alice@example.com', 'tok-123', 'Alice');
    expect(sentMail).toHaveBeenCalledTimes(1);
    const args = sentMail.mock.calls[0][0] as {
      to: string;
      subject: string;
      text: string;
      html: string;
      from: string;
    };
    expect(args.to).toBe('alice@example.com');
    expect(args.subject).toBe('Verify your WordSmith account');
    expect(args.from).toBeTruthy();
  });

  it('embeds the token (url-encoded) in the verification link', async () => {
    await sendVerificationEmail('alice@example.com', 'a&b c', 'Alice');
    const args = sentMail.mock.calls[0][0] as { text: string; html: string };
    expect(args.text).toContain('/account/verify?token=a%26b%20c');
    expect(args.html).toContain('/account/verify?token=a%26b%20c');
  });

  it('escapes html-unsafe characters in displayName', async () => {
    await sendVerificationEmail('alice@example.com', 'tok', '<Alice & "friends">');
    const args = sentMail.mock.calls[0][0] as { text: string; html: string };
    // Plaintext keeps the raw name; HTML must escape.
    expect(args.text).toContain('<Alice & "friends">');
    expect(args.html).not.toContain('<Alice');
    expect(args.html).toContain('&lt;Alice');
    expect(args.html).toContain('&amp;');
    expect(args.html).toContain('&quot;');
  });
});

describe('emailService.sendPasswordResetEmail', () => {
  it('sends to the given address with the reset subject', async () => {
    await sendPasswordResetEmail('alice@example.com', 'tok-xyz', 'Alice');
    const args = sentMail.mock.calls[0][0] as { to: string; subject: string };
    expect(args.to).toBe('alice@example.com');
    expect(args.subject).toBe('Reset your WordSmith password');
  });

  it('embeds the reset token in the link', async () => {
    await sendPasswordResetEmail('alice@example.com', 'tok-xyz', 'Alice');
    const args = sentMail.mock.calls[0][0] as { text: string; html: string };
    expect(args.text).toContain('/account/reset?token=tok-xyz');
    expect(args.html).toContain('/account/reset?token=tok-xyz');
  });
});

describe('emailService.transporter caching', () => {
  it('createTransport is invoked at most once per process for either email helper', async () => {
    await sendVerificationEmail('a@b.com', 't', 'A');
    await sendPasswordResetEmail('a@b.com', 't', 'A');
    await sendVerificationEmail('a@b.com', 't', 'A');
    // First test in this file is what actually triggered the singleton init;
    // assert that nodemailer.createTransport was never called from inside *these*
    // calls (mock cleared in beforeEach).
    expect(nodemailer.createTransport).not.toHaveBeenCalled();
  });
});

describe('emailService — error propagation', () => {
  it('rethrows when the transport rejects', async () => {
    sentMail.mockRejectedValueOnce(new Error('SMTP down'));
    await expect(sendVerificationEmail('a@b.com', 't', 'A')).rejects.toThrow('SMTP down');
  });
});
