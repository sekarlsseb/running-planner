import { expect, test } from '@playwright/test'
import { ADMIN_EMAIL, USER_EMAIL, mailCursor, signIn } from './helpers'
import { waitForSignInCode } from './mailpit'

test('landing page links to sign in', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Train smarter')
  await page.getByRole('link', { name: 'Get started' }).click()
  await expect(page).toHaveURL(/\/sign-in$/)
})

test('visitors are redirected from protected pages', async ({ page }) => {
  await page.goto('/app')
  await expect(page).toHaveURL(/\/sign-in$/)
})

test('a user signs in with a magic link and signs out', async ({ page }) => {
  await signIn(page, USER_EMAIL)
  await expect(page.getByRole('heading', { name: /welcome/i })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)

  await page.goto('/admin')
  await expect(page).toHaveURL(/\/app$/)

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/app')
  await expect(page).toHaveURL(/\/sign-in$/)
})

test('a user signs in with the 6-digit code from the email', async ({ page }) => {
  const since = mailCursor()
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(USER_EMAIL)
  await page.getByRole('button', { name: /email me a sign-in link/i }).click()
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible()

  await page.getByLabel('6-digit code').fill('000 000')
  await page.getByRole('button', { name: 'Sign in with code' }).click()
  // A wrong guess is refused (the real code is almost certainly different).
  const code = await waitForSignInCode(USER_EMAIL, since)
  if (code !== '000 000') await expect(page.getByText(/code is not right/i)).toBeVisible()

  await page.getByLabel('6-digit code').fill(code)
  await page.getByRole('button', { name: 'Sign in with code' }).click()
  await expect(page).toHaveURL(/\/app$/)
})

test('a used magic link cannot be reused', async ({ page, context }) => {
  const link = await signIn(page, USER_EMAIL)
  await context.clearCookies()
  await page.goto(link)
  await expect(page).toHaveURL(/\/sign-in\?error=/)
  await expect(page.getByRole('alert')).toBeVisible()
})

test('an admin adds and removes a user', async ({ page }) => {
  const email = `e2e-${Date.now()}@running-planner.local`
  await signIn(page, ADMIN_EMAIL)
  await page.getByRole('link', { name: 'Admin' }).click()
  await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible()

  const form = page.getByRole('form', { name: 'Add user' })
  await form.getByLabel('Email').fill(email)
  await form.getByLabel('Name').fill('E2E Runner')
  await form.getByRole('button', { name: 'Add user' }).click()
  await expect(page.getByRole('cell', { name: email, exact: true })).toBeVisible()

  await page.getByRole('button', { name: `Remove ${email}` }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('cell', { name: email, exact: true })).toHaveCount(0)
})
