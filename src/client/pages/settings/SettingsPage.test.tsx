import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse, type JsonBodyType } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { normalUser } from '@client/test/fixtures'
import { server } from '@client/test/msw-server'
import { mockSession, renderWithProviders } from '@client/test/render'
import { SettingsPage } from './SettingsPage'

vi.mock('@client/lib/session')

/** Records JSON bodies posted to `path` and answers with `response`. */
function capture(path: string, response: JsonBodyType = { status: true }) {
  const calls: Record<string, unknown>[] = []
  server.use(
    http.post(path, async ({ request }) => {
      calls.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json(response)
    }),
  )
  return calls
}

function renderPage(path = '/settings') {
  mockSession(normalUser)
  return renderWithProviders(<SettingsPage />, path)
}

const section = (name: string) => screen.getByRole('region', { name })

describe('SettingsPage', () => {
  describe('profile', () => {
    it('shows the current name and saves a new one', async () => {
      const calls = capture('/api/auth/update-user')
      const { user } = renderPage()
      const input = within(section('Profile')).getByLabelText('Name')
      expect(input).toHaveValue('Runner')
      await user.clear(input)
      await user.type(input, '  Ada  ')
      await user.click(within(section('Profile')).getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(calls).toEqual([{ name: 'Ada' }]))
      expect(await within(section('Profile')).findByRole('status')).toHaveTextContent('saved')
    })

    it('validates the name without calling the server', async () => {
      const calls = capture('/api/auth/update-user')
      const { user } = renderPage()
      await user.clear(within(section('Profile')).getByLabelText('Name'))
      await user.click(within(section('Profile')).getByRole('button', { name: 'Save' }))
      expect(within(section('Profile')).getByLabelText('Name')).toHaveAccessibleDescription(
        'Enter a name.',
      )
      expect(calls).toEqual([])
    })

    it('shows a server error', async () => {
      server.use(
        http.post('/api/auth/update-user', () =>
          HttpResponse.json({ message: 'Use at most 50 characters.' }, { status: 400 }),
        ),
      )
      const { user } = renderPage()
      await user.click(within(section('Profile')).getByRole('button', { name: 'Save' }))
      expect(
        await within(section('Profile')).findByText('Use at most 50 characters.'),
      ).toBeInTheDocument()
    })
  })

  describe('email', () => {
    it('starts an email change and explains the two steps', async () => {
      const calls = capture('/api/auth/change-email')
      const { user } = renderPage()
      const email = section('Email')
      expect(email).toHaveTextContent('runner@example.com')
      await user.type(within(email).getByLabelText('New email address'), 'New@Example.com')
      await user.click(within(email).getByRole('button', { name: 'Change email' }))
      await waitFor(() =>
        expect(calls).toEqual([
          { newEmail: 'new@example.com', callbackURL: '/settings?email=changed' },
        ]),
      )
      const notice = await within(email).findByRole('status')
      expect(notice).toHaveTextContent('confirmation link to runner@example.com')
      expect(notice).toHaveTextContent('verification link to new@example.com')
    })

    it.each([
      ['not-an-email', 'Enter a valid email address.'],
      ['runner@example.com', 'That is already your email address.'],
    ])('rejects %s', async (value, message) => {
      const calls = capture('/api/auth/change-email')
      const { user } = renderPage()
      const email = section('Email')
      await user.type(within(email).getByLabelText('New email address'), value)
      await user.click(within(email).getByRole('button', { name: 'Change email' }))
      expect(within(email).getByLabelText('New email address')).toHaveAccessibleDescription(message)
      expect(calls).toEqual([])
    })

    it('shows a server error', async () => {
      server.use(
        http.post('/api/auth/change-email', () =>
          HttpResponse.json({ message: 'Too many requests' }, { status: 429 }),
        ),
      )
      const { user } = renderPage()
      const email = section('Email')
      await user.type(within(email).getByLabelText('New email address'), 'n@example.com')
      await user.click(within(email).getByRole('button', { name: 'Change email' }))
      expect(await within(email).findByRole('alert')).toHaveTextContent('Too many requests')
    })

    it('confirms when the change has completed', () => {
      renderPage('/settings?email=changed')
      expect(within(section('Email')).getByRole('status')).toHaveTextContent(
        'email address has been changed',
      )
    })
  })

  describe('devices', () => {
    it('signs out other devices', async () => {
      const calls = capture('/api/auth/revoke-other-sessions')
      const { user } = renderPage()
      const devices = section('Devices')
      expect(await within(devices).findByText(/also signed in on 1 other device/)).toBeVisible()
      await user.click(within(devices).getByRole('button', { name: 'Sign out other devices' }))
      await waitFor(() => expect(calls).toHaveLength(1))
      expect(await within(devices).findByRole('status')).toHaveTextContent('signed out')
    })

    it('disables the button when this is the only device', async () => {
      server.use(
        http.get('/api/auth/list-sessions', () =>
          HttpResponse.json([{ id: 's1', token: 't1', createdAt: '2026-01-01' }]),
        ),
      )
      renderPage()
      const devices = section('Devices')
      expect(await within(devices).findByText(/only signed in on this device/)).toBeVisible()
      expect(within(devices).getByRole('button', { name: 'Sign out other devices' })).toBeDisabled()
    })
  })

  describe('delete account', () => {
    it('asks for confirmation, then sends the confirmation email', async () => {
      const calls = capture('/api/auth/delete-user', { success: true })
      const { user } = renderPage()
      const danger = section('Delete account')
      await user.click(within(danger).getByRole('button', { name: 'Delete my account' }))
      const dialog = screen.getByRole('alertdialog', { name: 'Delete your account?' })
      await user.click(within(dialog).getByRole('button', { name: 'Send confirmation link' }))
      await waitFor(() => expect(calls).toEqual([{ callbackURL: '/?deleted=1' }]))
      expect(await within(danger).findByRole('status')).toHaveTextContent('Check your email')
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('does nothing when cancelled', async () => {
      const calls = capture('/api/auth/delete-user')
      const { user } = renderPage()
      await user.click(screen.getByRole('button', { name: 'Delete my account' }))
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(calls).toEqual([])
    })

    it('shows why deletion was refused', async () => {
      server.use(
        http.post('/api/auth/delete-user', () =>
          HttpResponse.json({ message: 'You are the only admin.' }, { status: 400 }),
        ),
      )
      const { user } = renderPage()
      await user.click(screen.getByRole('button', { name: 'Delete my account' }))
      await user.click(screen.getByRole('button', { name: 'Send confirmation link' }))
      expect(await within(section('Delete account')).findByRole('alert')).toHaveTextContent(
        'You are the only admin.',
      )
    })
  })
})
