import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { adminUser, normalUser } from '@client/test/fixtures'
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
