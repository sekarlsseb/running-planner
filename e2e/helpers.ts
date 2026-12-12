import { expect, type Page } from '@playwright/test'
import { waitForMagicLink } from './mailpit'

export const ADMIN_EMAIL = 'e2e-admin@running-planner.local'
export const USER_EMAIL = 'e2e-user@running-planner.local'

/** A fresh address, so self-signup and account changes don't affect other tests. */
export const uniqueEmail = (prefix: string) =>
  `e2e-${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@running-planner.local`

/** Mailpit timestamps have second precision. */
export const mailCursor = () => new Date(Date.now() - 1000)

/**
 * Signs in through the UI and Mailpit. Returns the magic link that was used.
 * New users without a name land on /welcome instead of /app.
 */
export async function signIn(page: Page, email: string, landing = /\/app$/): Promise<string> {
  // Mailpit timestamps have second precision
  const since = new Date(Date.now() - 1000)
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: /email me a sign-in link/i }).click()
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible()
  const link = await waitForMagicLink(email, since)
  await page.goto(link)
  await expect(page).toHaveURL(landing)
  return link
}
