import { expect, test } from '@playwright/test'
import { mailCursor, signIn, uniqueEmail, USER_EMAIL } from './helpers'
import { waitForEmailLink } from './mailpit'

test('a new user is asked for a name and greeted by it', async ({ page }) => {
  await signIn(page, uniqueEmail('welcome'), /\/welcome$/)
  await expect(page.getByRole('heading', { name: /welcome to running planner/i })).toBeVisible()
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Ada Runner')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/app$/)
  await expect(page.getByRole('heading', { name: 'Welcome, Ada Runner' })).toBeVisible()
})

test('a new user can skip the welcome step and add a name later', async ({ page }) => {
  await signIn(page, uniqueEmail('skip'), /\/welcome$/)
  await page.getByRole('link', { name: 'Skip for now' }).click()
  await expect(page).toHaveURL(/\/app$/)

  // The skip is remembered: /app no longer redirects, but shows a nudge
  await page.reload()
  await expect(page).toHaveURL(/\/app$/)
  await page.getByRole('link', { name: 'Add your name in Settings' }).click()

  await expect(page).toHaveURL(/\/settings$/)
  const profile = page.getByRole('region', { name: 'Profile' })
  await profile.getByRole('textbox', { name: 'Name', exact: true }).fill('Later Runner')
  await profile.getByRole('button', { name: 'Save' }).click()
  await expect(profile.getByRole('status')).toContainText('saved')

  await page.getByRole('link', { name: 'My page' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome, Later Runner' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Add your name in Settings' })).toHaveCount(0)
})

test('a user changes email after approving from the old address', async ({ page }) => {
  const oldEmail = uniqueEmail('old')
  const newEmail = uniqueEmail('new')
  await signIn(page, oldEmail, /\/welcome$/)
  await page.goto('/settings')

  const section = page.getByRole('region', { name: 'Email' })
  let since = mailCursor()
  await section.getByLabel('New email address').fill(newEmail)
  await section.getByRole('button', { name: 'Change email' }).click()
  await expect(section.getByRole('status')).toContainText(`confirmation link to ${oldEmail}`)

  // Step 1: approve from the old address
  const approve = await waitForEmailLink(oldEmail, since)
  since = mailCursor()
  await page.goto(approve)

  // Step 2: verify the new address
  const verify = await waitForEmailLink(newEmail, since)
  await page.goto(verify)
  await expect(page).toHaveURL(/\/settings\?email=changed$/)
  await expect(page.getByRole('region', { name: 'Email' })).toContainText(newEmail)

  // The new address signs in to the same account
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await signIn(page, newEmail, /\/(app|welcome)$/)
  await page.goto('/settings')
  await expect(page.getByRole('region', { name: 'Email' })).toContainText(newEmail)
})

test('a user signs out their other devices', async ({ browser }) => {
  // browser.newPage() gives each page its own context, i.e. its own cookies
  const laptop = await browser.newPage()
  const phone = await browser.newPage()
  await signIn(laptop, USER_EMAIL)
  await signIn(phone, USER_EMAIL)

  await laptop.goto('/settings')
  const devices = laptop.getByRole('region', { name: 'Devices' })
  await expect(devices).toContainText(/also signed in on \d+ other device/)
  await devices.getByRole('button', { name: 'Sign out other devices' }).click()
  await expect(devices.getByRole('status')).toContainText('signed out')

  await phone.goto('/app')
  await expect(phone).toHaveURL(/\/sign-in$/)
  await laptop.goto('/app')
  await expect(laptop).toHaveURL(/\/app$/)
  await Promise.all([laptop.close(), phone.close()])
})

test('a user deletes their account via the emailed link', async ({ page }) => {
  const email = uniqueEmail('delete')
  await signIn(page, email, /\/welcome$/)
  await page.goto('/settings')

  const since = mailCursor()
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Send confirmation link' })
    .click()
  await expect(
    page.getByRole('region', { name: 'Delete account' }).getByRole('status'),
  ).toContainText('Check your email')

  await page.goto(await waitForEmailLink(email, since))
  await expect(page).toHaveURL(/\/\?deleted=1$/)
  await expect(page.getByRole('status')).toContainText('account has been deleted')
  await page.goto('/app')
  await expect(page).toHaveURL(/\/sign-in$/)
})
