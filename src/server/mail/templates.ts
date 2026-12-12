import type { MailMessage } from './mailer'

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function magicLinkEmail(to: string, url: string, expiresInMinutes: number): MailMessage {
  const safeUrl = escapeHtml(url)
  return {
    to,
    subject: 'Sign in to Running Planner',
    text: [
      'Click the link below to sign in to Running Planner:',
      '',
      url,
      '',
      `The link expires in ${expiresInMinutes} minutes and can only be used once.`,
      "If you didn't request this email you can safely ignore it.",
    ].join('\n'),
    html: `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #15191f;">
    <h1 style="font-size: 20px;">Sign in to Running Planner</h1>
    <p>Click the button below to sign in.</p>
    <p>
      <a href="${safeUrl}" style="display: inline-block; padding: 12px 20px; background: #1f6feb; color: #ffffff; border-radius: 6px; text-decoration: none; font-weight: 600;">Sign in</a>
    </p>
    <p style="font-size: 13px; color: #5b6573;">
      The link expires in ${expiresInMinutes} minutes and can only be used once.<br />
      If you didn't request this email you can safely ignore it.
    </p>
  </body>
</html>`,
  }
}
