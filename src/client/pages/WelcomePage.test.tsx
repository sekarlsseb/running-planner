import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { useAuthSession } from '@client/lib/session'
import { welcomeSkippedKey } from '@client/lib/profile-api'
import { normalUser, unnamedUser } from '@client/test/fixtures'
import { server } from '@client/test/msw-server'
import { mockSession, renderRoute } from '@client/test/render'

vi.mock('@client/lib/session')

describe('WelcomePage', () => {
  it('saves the name, refreshes the session and continues to /app', async () => {
    const calls: unknown[] = []
    server.use(
      http.post('/api/auth/update-user', async ({ request }) => {
        calls.push(await request.json())
        return HttpResponse.json({ status: true })
      }),
    )
    mockSession(unnamedUser)
    const refetch = vi.mocked(useAuthSession)().refetch
    vi.mocked(refetch).mockImplementation(async () => mockSession({ ...unnamedUser, name: 'Ada' }))
    const { router, user } = renderRoute('/welcome')

    expect(screen.getByRole('heading', { name: /welcome/i })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Name'), 'Ada')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/app'))
    expect(calls).toEqual([{ name: 'Ada' }])
    expect(refetch).toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: 'Welcome, Ada' })).toBeInTheDocument()
  })

  it('requires a name before continuing', async () => {
    mockSession(unnamedUser)
    const { router, user } = renderRoute('/welcome')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter a name.')
    expect(router.state.location.pathname).toBe('/welcome')
  })

  it('can be skipped, and is remembered', async () => {
    mockSession(unnamedUser)
    const { router, user } = renderRoute('/welcome')
    await user.click(screen.getByRole('link', { name: 'Skip for now' }))
    expect(router.state.location.pathname).toBe('/app')
    expect(localStorage.getItem(welcomeSkippedKey(unnamedUser.id))).toBe('1')
    expect(screen.getByRole('link', { name: 'Add your name in Settings' })).toHaveAttribute(
      'href',
      '/settings',
    )
  })

  it('sends users who already have a name to /app', () => {
    mockSession(normalUser)
    const { router } = renderRoute('/welcome')
    expect(router.state.location.pathname).toBe('/app')
  })
})
