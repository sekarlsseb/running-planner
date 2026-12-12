import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@client/test/msw-server'
import { renderWithProviders } from '@client/test/render'
import { SignInPage } from './SignInPage'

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
})
