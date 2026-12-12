import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { passkeyAuth } from '@client/lib/auth-client'
import { server } from '@client/test/msw-server'
import { renderWithProviders } from '@client/test/render'
import { SignInPage } from './SignInPage'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Pretends the browser supports passkeys (jsdom does not). */
function stubPasskeySupport(autofill = false) {
  vi.stubGlobal(
    'PublicKeyCredential',
    Object.assign(function PublicKeyCredential() {}, {
      isConditionalMediationAvailable: () => Promise.resolve(autofill),
    }),
  )
}

async function requestEmail(email = 'runner@example.com') {
  const utils = renderWithProviders(<SignInPage />, '/sign-in')
  await utils.user.type(screen.getByLabelText('Email'), email)
  await utils.user.click(screen.getByRole('button', { name: /email me/i }))
  await screen.findByRole('heading', { name: 'Check your inbox' })
  return utils
}

describe('SignInPage', () => {
  it('validates the email address', async () => {
    const { user } = renderWithProviders(<SignInPage />, '/sign-in')
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: /email me/i }))
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
  })

  it('requests a magic link and shows the confirmation', async () => {
    let body: Record<string, unknown> = {}
    server.use(
      http.post('/api/auth/sign-in/magic-link', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ status: true })
      }),
    )
    const { user } = renderWithProviders(<SignInPage />, '/sign-in')
    await user.type(screen.getByLabelText('Email'), '  Runner@Example.com ')
    await user.click(screen.getByRole('button', { name: /email me/i }))

    expect(await screen.findByRole('heading', { name: 'Check your inbox' })).toBeInTheDocument()
    expect(screen.getByText('runner@example.com')).toBeInTheDocument()
    expect(body).toMatchObject({ email: 'runner@example.com', callbackURL: '/app' })

    await user.click(screen.getByRole('button', { name: 'Use a different email' }))
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('shows an error when the request fails', async () => {
    server.use(
      http.post('/api/auth/sign-in/magic-link', () =>
        HttpResponse.json({ message: 'Too many requests' }, { status: 429 }),
      ),
    )
    const { user } = renderWithProviders(<SignInPage />, '/sign-in')
    await user.type(screen.getByLabelText('Email'), 'runner@example.com')
    await user.click(screen.getByRole('button', { name: /email me/i }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /email me/i })).toBeEnabled()
  })

  it.each([
    ['EXPIRED_TOKEN', /expired/i],
    ['INVALID_TOKEN', /invalid/i],
    ['new_user_signup_disabled', /no account/i],
    ['SOMETHING_ELSE', /sign-in failed/i],
  ])('explains the %s link error', (code, text) => {
    renderWithProviders(<SignInPage />, `/sign-in?error=${code}`)
    expect(screen.getByRole('alert')).toHaveTextContent(text)
  })

  describe('email code', () => {
    it('signs in with the code, ignoring the space', async () => {
      let body: Record<string, unknown> = {}
      server.use(
        http.post('/api/auth/sign-in/email-otp', async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>
          return HttpResponse.json({ token: 't', user: { id: 'u1' } })
        }),
      )
      const { user } = await requestEmail()
      expect(screen.getByRole('status')).toHaveTextContent(/link and a 6-digit code/)
      await user.type(screen.getByLabelText('6-digit code'), '123 456')
      await user.click(screen.getByRole('button', { name: 'Sign in with code' }))
      await waitFor(() => expect(body).toEqual({ email: 'runner@example.com', otp: '123456' }))
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('validates the code without calling the server', async () => {
      const spy = vi.fn()
      server.use(http.post('/api/auth/sign-in/email-otp', spy))
      const { user } = await requestEmail()
      await user.type(screen.getByLabelText('6-digit code'), '12a')
      await user.click(screen.getByRole('button', { name: 'Sign in with code' }))
      expect(screen.getByLabelText('6-digit code')).toHaveAccessibleDescription(
        'Enter the 6-digit code from the email.',
      )
      expect(spy).not.toHaveBeenCalled()
    })

    it.each([
      ['INVALID_OTP', /not right/i],
      ['OTP_EXPIRED', /expired/i],
      ['TOO_MANY_ATTEMPTS', /request a new email/i],
    ])('explains the %s error', async (code, text) => {
      server.use(
        http.post('/api/auth/sign-in/email-otp', () =>
          HttpResponse.json({ code, message: code }, { status: 400 }),
        ),
      )
      const { user } = await requestEmail()
      await user.type(screen.getByLabelText('6-digit code'), '123456')
      await user.click(screen.getByRole('button', { name: 'Sign in with code' }))
      await waitFor(() =>
        expect(screen.getByLabelText('6-digit code')).toHaveAccessibleDescription(text),
      )
    })
  })

  describe('passkey', () => {
    it('is not offered when the browser has no passkey support', () => {
      renderWithProviders(<SignInPage />, '/sign-in')
      expect(screen.queryByRole('button', { name: /passkey/i })).not.toBeInTheDocument()
    })

    it('signs in with a passkey', async () => {
      stubPasskeySupport()
      const passkey = vi
        .spyOn(passkeyAuth, 'signIn')
        .mockResolvedValue({ data: { session: {} }, error: null } as never)
      const { user } = renderWithProviders(<SignInPage />, '/sign-in')
      await user.click(screen.getByRole('button', { name: 'Sign in with a passkey' }))
      expect(passkey).toHaveBeenCalledWith()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('shows an error when the passkey sign-in fails or is cancelled', async () => {
      stubPasskeySupport()
      vi.spyOn(passkeyAuth, 'signIn').mockResolvedValue({
        data: null,
        error: { code: 'AUTH_CANCELLED', message: 'Auth cancelled', status: 400 },
      } as never)
      const { user } = renderWithProviders(<SignInPage />, '/sign-in')
      await user.click(screen.getByRole('button', { name: 'Sign in with a passkey' }))
      expect(await screen.findByRole('alert')).toHaveTextContent(/use the email link/i)
      expect(screen.getByRole('button', { name: 'Sign in with a passkey' })).toBeEnabled()
    })

    it('offers saved passkeys in autofill when the browser supports it', async () => {
      stubPasskeySupport(true)
      const passkey = vi
        .spyOn(passkeyAuth, 'signIn')
        .mockResolvedValue({ data: null, error: null } as never)
      renderWithProviders(<SignInPage />, '/sign-in')
      expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email webauthn')
      await waitFor(() => expect(passkey).toHaveBeenCalledWith({ autoFill: true }))
    })
  })
})
