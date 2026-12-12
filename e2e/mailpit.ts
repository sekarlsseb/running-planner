import { expect } from '@playwright/test'

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://localhost:8025'

interface MailpitSummary {
  ID: string
  Created: string
}

/** Waits for the newest email to `to` received after `since` and returns its first link. */
export async function waitForEmailLink(to: string, since: Date): Promise<string> {
  let link: string | undefined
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
        link = msg.Text.match(/https?:\/\/\S+/)?.[0]
        return link
      },
      { message: `email with a link to ${to}`, timeout: 15_000 },
    )
    .toBeTruthy()
  return link!
}

export const waitForMagicLink = waitForEmailLink
