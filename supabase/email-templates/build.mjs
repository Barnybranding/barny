// Builds the branded account emails (sign-up, invite, password reset, ...)
// that Supabase Auth sends. Run: node supabase/email-templates/build.mjs
// Then apply them with the Supabase Management API (see apply.mjs).
//
// Email clients are picky, so everything is table-based with inline styles.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.barny.online';
const PLUM = '#4c1d95';
const ORANGE = '#f68b1e';

function layout({ preheader, heading, paragraphs, button, afterButton = [], reason }) {
  const p = (t) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2833;">${t}</p>`;
  const small = (t) => `<p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#6a6474;">${t}</p>`;
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:#f4f2f7;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2f7;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Helvetica,Arial,sans-serif;">
    <tr><td style="padding:24px 32px 8px;"><a href="${SITE}" style="text-decoration:none;"><img src="${SITE}/images/logo.jpg" width="130" height="50" alt="Barny Branding Co." style="display:block;border:0;height:50px;width:auto;"></a></td></tr>
    <tr><td style="padding:8px 32px 0;"><div style="height:3px;width:48px;background:${ORANGE};"></div></td></tr>
    <tr><td style="padding:24px 32px 8px;">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:#1d1b22;">${heading}</h1>
      ${paragraphs.map(p).join('\n      ')}
    </td></tr>
    <tr><td style="padding:8px 32px 24px;">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${ORANGE};border-radius:999px;">
        <a href="${button.href}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${button.label}</a>
      </td></tr></table>
    </td></tr>
    <tr><td style="padding:0 32px 8px;">
      ${button.fallback ? small(`If the button doesn't work, copy this link into your browser:<br><a href="${button.href}" style="color:${PLUM};word-break:break-all;">${button.href}</a>`) : ''}
      ${afterButton.map(small).join('\n      ')}
    </td></tr>
    <tr><td style="padding:16px 32px 28px;border-top:1px solid #ece9f2;">
      ${small(reason)}
      <p style="margin:0;font-size:13px;line-height:1.6;color:#6a6474;"><strong style="color:#1d1b22;">Barny Branding Co.</strong> &middot; Printing, signage and branded merchandise<br>
      Call <a href="tel:+2348157008833" style="color:${PLUM};">0815 700 8833</a> &middot; <a href="mailto:barnybranding@gmail.com" style="color:${PLUM};">barnybranding@gmail.com</a> &middot; <a href="${SITE}" style="color:${PLUM};">www.barny.online</a></p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>
`;
}

const link = '{{ .ConfirmationURL }}';

export const templates = {
  confirmation: {
    subject: 'Confirm your email to start ordering with Barny Branding',
    html: layout({
      preheader: 'One quick step to activate your Barny Branding account.',
      heading: 'Confirm your email address',
      paragraphs: [
        'Thanks for creating a Barny Branding account. Please confirm <strong>{{ .Email }}</strong> so we can send you quote replies and order updates.',
      ],
      button: { href: link, label: 'Confirm my email', fallback: true },
      afterButton: ["If you didn't create an account with us, you can safely ignore this email."],
      reason: "You're receiving this because someone used this email address to create a Barny Branding Co. account.",
    }),
  },
  invite: {
    subject: "You've been invited to join the Barny Branding team",
    html: layout({
      preheader: 'Set your password to start handling customer requests.',
      heading: "You've been invited to the Barny Branding team",
      paragraphs: [
        "You've been added as a team member on the Barny Branding Co. staff console, where you'll pick up customer quote requests and chat with customers.",
        'Choose a password to finish setting up your account.',
      ],
      button: { href: link, label: 'Set my password', fallback: true },
      afterButton: ['This invitation link works for 24 hours. If it has expired, ask the person who invited you to send a new one.', "If you weren't expecting this, you can ignore the email."],
      reason: "You're receiving this because a Barny Branding Co. administrator invited this email address to join the staff team.",
    }),
  },
  recovery: {
    subject: 'Reset your Barny Branding password',
    html: layout({
      preheader: 'Use this link to choose a new password.',
      heading: 'Reset your password',
      paragraphs: ['We received a request to reset the password for your Barny Branding account. Choose a new one with the button below.'],
      button: { href: link, label: 'Choose a new password', fallback: true },
      afterButton: ["If you didn't ask for this, you can ignore this email — your password won't change."],
      reason: 'You\'re receiving this because a password reset was requested for this email address.',
    }),
  },
  magic_link: {
    subject: 'Your Barny Branding sign-in link',
    html: layout({
      preheader: 'Use this link to sign in.',
      heading: 'Sign in to Barny Branding',
      paragraphs: ['Use the button below to sign in. The link works once and expires shortly.'],
      button: { href: link, label: 'Sign in', fallback: true },
      afterButton: ["If you didn't request this, you can ignore this email."],
      reason: "You're receiving this because a sign-in link was requested for this email address.",
    }),
  },
  email_change: {
    subject: 'Confirm your new email address | Barny Branding',
    html: layout({
      preheader: 'Confirm the change to your Barny Branding account email.',
      heading: 'Confirm your new email address',
      paragraphs: ['You asked to change your Barny Branding account email to <strong>{{ .NewEmail }}</strong>. Confirm it with the button below.'],
      button: { href: link, label: 'Confirm new email', fallback: true },
      afterButton: ["If you didn't ask for this change, ignore this email and your address stays as it is."],
      reason: "You're receiving this because a change of email address was requested on your account.",
    }),
  },
  reauthentication: {
    subject: 'Your Barny Branding verification code',
    html: layout({
      preheader: 'Your one-time verification code.',
      heading: 'Your verification code',
      paragraphs: ['Enter this code to confirm it\'s you:', '<span style="display:inline-block;padding:12px 20px;font-size:28px;letter-spacing:6px;font-weight:bold;background:#f4f2f7;border-radius:8px;color:#1d1b22;">{{ .Token }}</span>'],
      button: { href: SITE, label: 'Open Barny Branding', fallback: false },
      afterButton: ["The code expires shortly. If you didn't request it, you can ignore this email."],
      reason: "You're receiving this because a verification code was requested for your account.",
    }),
  },
};

const here = dirname(fileURLToPath(import.meta.url));
mkdirSync(join(here, 'dist'), { recursive: true });
for (const [name, t] of Object.entries(templates)) writeFileSync(join(here, 'dist', `${name}.html`), t.html);
console.log('Built', Object.keys(templates).join(', '));
