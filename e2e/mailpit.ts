import { expect } from '@playwright/test'

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://localhost:8025'

interface MailpitSummary {
  ID: string
  Created: string
}

/** Waits for the newest email to `to` received after `since` and returns its text body. */
export async function waitForEmailText(to: string, since: Date): Promise<string> {
  let text: string | undefined
  await expect
    .poll(
      async () => {
        const res = await fetch(
          `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`,
        )
        if (!res.ok) return undefined
        const { messages } = (await res.json()) as { messages: MailpitSummary[] }
        const fresh = messages.find((m) => new Date(m.Created) >= since)
        if (!fresh) return undefined
        const msg = (await (await fetch(`${MAILPIT_URL}/api/v1/message/${fresh.ID}`)).json()) as {
          Text: string
        }
        text = msg.Text
        return text
      },
      { message: `email to ${to}`, timeout: 15_000 },
    )
    .toBeTruthy()
  return text!
}

/** Waits for the newest email to `to` received after `since` and returns its first link. */
export async function waitForEmailLink(to: string, since: Date): Promise<string> {
  const link = (await waitForEmailText(to, since)).match(/https?:\/\/\S+/)?.[0]
  if (!link) throw new Error(`no link in the email to ${to}`)
  return link
}

/** Waits for a sign-in email and returns its 6-digit code as written ("123 456"). */
export async function waitForSignInCode(to: string, since: Date): Promise<string> {
  const code = (await waitForEmailText(to, since)).match(/\b\d{3} \d{3}\b/)?.[0]
  if (!code) throw new Error(`no code in the email to ${to}`)
  return code
}

export const waitForMagicLink = waitForEmailLink
