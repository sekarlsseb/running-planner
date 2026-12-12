import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { signIn, uniqueEmail } from './helpers'

/** Gives the page a software authenticator that says yes to every passkey prompt. */
async function addVirtualAuthenticator(context: BrowserContext, page: Page) {
  const cdp = await context.newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  })
}

test('a user adds a passkey, signs in with it and removes it', async ({ page, context }) => {
  await addVirtualAuthenticator(context, page)
  const email = uniqueEmail('passkey')
  await signIn(page, email, /\/welcome$/)
  await page.getByRole('link', { name: 'Skip for now' }).click()

  await page.goto('/settings')
  const passkeys = page.getByRole('region', { name: 'Passkeys' })
  await expect(passkeys.getByText(/no passkeys yet/i)).toBeVisible()
  await passkeys.getByRole('button', { name: 'Add a passkey' }).click()
  await expect(passkeys.getByText('Your passkey has been added.')).toBeVisible()
  await expect(passkeys.getByRole('list', { name: 'Your passkeys' })).toContainText('Chrome on')

  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)

  await page.goto('/sign-in')
  // With a passkey saved, Chromium completes the autofill request on its own;
  // fall back to the button if it does not.
  await page
    .waitForURL(/\/app$/, { timeout: 3_000 })
    .catch(() => page.getByRole('button', { name: 'Sign in with a passkey' }).click())
  await expect(page).toHaveURL(/\/app$/)

  await page.goto('/settings')
  await passkeys.getByRole('button', { name: /^Remove / }).click()
  await page
    .getByRole('alertdialog', { name: 'Remove this passkey?' })
    .getByRole('button', { name: 'Remove passkey' })
    .click()
  await expect(passkeys.getByText(/no passkeys yet/i)).toBeVisible()
})
