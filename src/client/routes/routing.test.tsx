import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { welcomeSkippedKey } from '@client/lib/profile-api'
import { adminUser, normalUser, unnamedUser } from '@client/test/fixtures'
import { mockSession, renderRoute } from '@client/test/render'

vi.mock('@client/lib/session')

describe('routing and guards', () => {
  it('shows the landing page to visitors', () => {
    mockSession(null)
    renderRoute('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/train smarter/i)
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/sign-in')
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('redirects visitors from /app to /sign-in', async () => {
    mockSession(null)
    const { router } = renderRoute('/app')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('redirects visitors from /admin to /sign-in', async () => {
    mockSession(null)
    const { router } = renderRoute('/admin')
    await screen.findByRole('heading', { name: 'Sign in' })
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('shows a loading state while the session is pending', () => {
    mockSession(null, true)
    renderRoute('/app')
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('shows the user page to signed-in users', () => {
    mockSession(normalUser)
    renderRoute('/app')
    expect(screen.getByRole('heading', { name: 'Welcome, Runner' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
    expect(screen.queryByText(/add your name/i)).not.toBeInTheDocument()
  })

  it('sends users without a name from /app to the welcome step', () => {
    mockSession(unnamedUser)
    const { router } = renderRoute('/app')
    expect(router.state.location.pathname).toBe('/welcome')
  })

  it('shows /app with a banner once the welcome step was skipped', () => {
    localStorage.setItem(welcomeSkippedKey(unnamedUser.id), '1')
    mockSession(unnamedUser)
    renderRoute('/app')
    expect(screen.getByRole('heading', { name: 'Welcome, new@example.com' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add your name in Settings' })).toBeInTheDocument()
  })

  it('shows the settings page to signed-in users', async () => {
    mockSession(normalUser)
    renderRoute('/settings')
    expect(screen.getByRole('heading', { name: 'Settings', level: 1 })).toBeInTheDocument()
    await screen.findByText(/also signed in/)
  })

  it.each([['/settings'], ['/welcome']])('redirects visitors from %s to /sign-in', (path) => {
    mockSession(null)
    const { router } = renderRoute(path)
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('tells visitors when their account was deleted', () => {
    mockSession(null)
    renderRoute('/?deleted=1')
    expect(screen.getByRole('status')).toHaveTextContent('account has been deleted')
  })

  it('sends signed-in users from /sign-in to /app', () => {
    mockSession(normalUser)
    const { router } = renderRoute('/sign-in')
    expect(router.state.location.pathname).toBe('/app')
  })

  it('sends non-admins away from /admin', () => {
    mockSession(normalUser)
    const { router } = renderRoute('/admin')
    expect(router.state.location.pathname).toBe('/app')
  })

  it('shows the admin page and nav link to admins', async () => {
    mockSession(adminUser)
    renderRoute('/admin')
    expect(screen.getByRole('heading', { name: 'Administration' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
    await screen.findByText('runner@example.com')
  })

  it('links signed-in users from the landing page to their page', () => {
    mockSession(normalUser)
    renderRoute('/')
    expect(screen.getByRole('link', { name: 'Go to my page' })).toHaveAttribute('href', '/app')
  })

  it('renders a 404 page for unknown routes', () => {
    mockSession(null)
    renderRoute('/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('signs out and returns to the start page', async () => {
    mockSession(normalUser)
    const { router, user } = renderRoute('/app')
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
