import type { MailMessage } from './mailer'

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

interface ActionEmail {
  to: string
  subject: string
  /** Heading shown at the top of the html email. */
  title: string
  /** Lines before the link (plain text; escaped for html). */
  intro: string[]
  /** Lines before the link in the text version. Defaults to `intro`. */
  textIntro?: string[]
  /** Plain-text lead-in for the link, e.g. "Click the link below to sign in". */
  textLead: string
  buttonLabel: string
  url: string
  /** Optional one-time code shown after the link, e.g. "123 456". */
  code?: string
  /** Small print after the link (plain text; escaped for html). */
  footer: string[]
}

const CODE_LEAD = 'Or enter this code on the sign-in page'

/** "123456" → "123 456", easier to read and type. */
export const formatCode = (code: string) =>
  code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code

/** Renders a transactional email with one call-to-action link, as text and html. */
function actionEmail(e: ActionEmail): MailMessage {
  const safeUrl = escapeHtml(e.url)
  const introHtml = e.intro.map((l) => `    <p>${escapeHtml(l)}</p>\n`).join('')
  const codeText = e.code ? [`${CODE_LEAD}:`, '', e.code, ''] : []
  const codeHtml = e.code
    ? `    <p>${CODE_LEAD}:</p>
    <p style="font-size: 28px; font-weight: 700; letter-spacing: 4px; font-family: ui-monospace, monospace;">${escapeHtml(e.code)}</p>
`
    : ''
  return {
    to: e.to,
    subject: e.subject,
    text: [
      ...(e.textIntro ?? e.intro),
      `${e.textLead}:`,
      '',
      e.url,
      '',
      ...codeText,
      ...e.footer,
    ].join('\n'),
    html: `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #15191f;">
    <h1 style="font-size: 20px;">${escapeHtml(e.title)}</h1>
${introHtml}    <p>
      <a href="${safeUrl}" style="display: inline-block; padding: 12px 20px; background: #1f6feb; color: #ffffff; border-radius: 6px; text-decoration: none; font-weight: 600;">${escapeHtml(e.buttonLabel)}</a>
    </p>
${codeHtml}    <p style="font-size: 13px; color: #5b6573;">
      ${e.footer.map(escapeHtml).join('<br />\n      ')}
    </p>
  </body>
</html>`,
  }
}

export function magicLinkEmail(
  to: string,
  url: string,
  code: string,
  expiresInMinutes: number,
): MailMessage {
  return actionEmail({
    to,
    subject: 'Sign in to Running Planner',
    title: 'Sign in to Running Planner',
    intro: ['Click the button below to sign in.'],
    textIntro: [],
    textLead: 'Click the link below to sign in to Running Planner',
    buttonLabel: 'Sign in',
    url,
    code: formatCode(code),
    footer: [
      `The link and the code expire in ${expiresInMinutes} minutes and can only be used once.`,
      "If you didn't request this email you can safely ignore it.",
    ],
  })
}

/** Sent to the CURRENT address: step 1 of an email change. */
export function changeEmailConfirmationEmail(
  to: string,
  newEmail: string,
  url: string,
): MailMessage {
  return actionEmail({
    to,
    subject: 'Confirm your new email address for Running Planner',
    title: 'Confirm email change',
    intro: [
      'Someone (hopefully you) asked to change the email address of your Running Planner account.',
      `New address: ${newEmail}`,
    ],
    textIntro: [
      'Someone (hopefully you) asked to change the email address of your Running Planner account.',
      `New address: ${newEmail}`,
      '',
    ],
    textLead: 'To approve the change, click the link below',
    buttonLabel: 'Approve change',
    url,
    footer: [
      'After you approve, we send a verification link to the new address.',
      "If you didn't ask for this, ignore this email; your address stays the same.",
    ],
  })
}

/** Sent to the NEW address: step 2 of an email change. */
export function verifyNewEmailEmail(to: string, url: string): MailMessage {
  return actionEmail({
    to,
    subject: 'Verify your new email address for Running Planner',
    title: 'Verify your new email address',
    intro: ['Click the button below to start using this address for Running Planner.'],
    textIntro: [],
    textLead: 'Click the link below to verify this address for Running Planner',
    buttonLabel: 'Verify email',
    url,
    footer: ["If you didn't ask for this, you can safely ignore this email."],
  })
}

export function deleteAccountEmail(to: string, url: string): MailMessage {
  return actionEmail({
    to,
    subject: 'Confirm deleting your Running Planner account',
    title: 'Delete your account',
    intro: [
      'Click the button below to permanently delete your Running Planner account.',
      'This cannot be undone.',
    ],
    textIntro: ['This cannot be undone.', ''],
    textLead: 'To permanently delete your account, click the link below',
    buttonLabel: 'Delete my account',
    url,
    footer: [
      'Open the link in the browser where you are signed in. It expires in 24 hours.',
      "If you didn't ask for this, ignore this email and nothing will change.",
    ],
  })
}
