import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { adminUser } from '@client/test/fixtures'
import { server } from '@client/test/msw-server'
import { mockSession, renderWithProviders } from '@client/test/render'
import { AdminPage } from './AdminPage'

vi.mock('@client/lib/session')

function capture(path: string) {
  const calls: Record<string, unknown>[] = []
  server.use(
    http.post(path, async ({ request }) => {
      calls.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json({ success: true, user: {} })
    }),
  )
  return calls
}

async function renderPage() {
  mockSession(adminUser)
  const utils = renderWithProviders(<AdminPage />, '/admin')
  await screen.findByText('runner@example.com')
  return utils
}

const rowFor = (email: string) =>
  screen.getByRole('cell', { name: email }).closest('tr') as HTMLElement

describe('AdminPage', () => {
  it('shows overview stats and the user list', async () => {
    await renderPage()
    expect(await screen.findByLabelText('Users: 3')).toBeInTheDocument()
    expect(screen.getByLabelText('Admins: 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Banned: 1')).toBeInTheDocument()
    expect(within(rowFor('admin@example.com')).getByText('You')).toBeInTheDocument()
    expect(
      within(rowFor('banned@example.com')).getByRole('button', {
        name: 'Unban banned@example.com',
      }),
    ).toBeInTheDocument()
  })

  it('adds a user', async () => {
    const calls = capture('/api/auth/admin/create-user')
    const { user } = await renderPage()
    const form = screen.getByRole('form', { name: 'Add user' })
    await user.type(within(form).getByLabelText('Email'), 'New@Example.com')
    await user.type(within(form).getByLabelText('Name'), 'New Runner')
    await user.selectOptions(within(form).getByLabelText('Role'), 'admin')
    await user.click(within(form).getByRole('button', { name: 'Add user' }))
    await waitFor(() =>
      expect(calls).toEqual([{ email: 'new@example.com', name: 'New Runner', role: 'admin' }]),
    )
    await waitFor(() => expect(within(form).getByLabelText('Email')).toHaveValue(''))
  })

  it('validates the add user form', async () => {
    const { user } = await renderPage()
    const form = screen.getByRole('form', { name: 'Add user' })
    await user.click(within(form).getByRole('button', { name: 'Add user' }))
    expect(within(form).getByRole('alert')).toHaveTextContent('valid email')
    await user.type(within(form).getByLabelText('Email'), 'a@b.co')
    await user.click(within(form).getByRole('button', { name: 'Add user' }))
    expect(within(form).getByRole('alert')).toHaveTextContent('Enter a name')
  })

  it('shows a server error when adding fails', async () => {
    server.use(
      http.post('/api/auth/admin/create-user', () =>
        HttpResponse.json({ message: 'User already exists' }, { status: 400 }),
      ),
    )
    const { user } = await renderPage()
    const form = screen.getByRole('form', { name: 'Add user' })
    await user.type(within(form).getByLabelText('Email'), 'runner@example.com')
    await user.type(within(form).getByLabelText('Name'), 'Dup')
    await user.click(within(form).getByRole('button', { name: 'Add user' }))
    expect(await within(form).findByRole('alert')).toHaveTextContent('User already exists')
  })

  it('removes a user after confirmation', async () => {
    const calls = capture('/api/auth/admin/remove-user')
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Remove runner@example.com' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Remove user?' })
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(calls).toEqual([{ userId: 'u-runner' }]))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('does nothing when the confirmation is cancelled', async () => {
    const calls = capture('/api/auth/admin/remove-user')
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Remove runner@example.com' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(calls).toEqual([])
  })

  it('promotes a user to admin', async () => {
    const calls = capture('/api/auth/admin/set-role')
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Make admin: runner@example.com' }))
    await user.click(screen.getByRole('button', { name: 'Change role' }))
    await waitFor(() => expect(calls).toEqual([{ userId: 'u-runner', role: 'admin' }]))
  })

  it('bans and unbans users', async () => {
    const bans = capture('/api/auth/admin/ban-user')
    const unbans = capture('/api/auth/admin/unban-user')
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Ban runner@example.com' }))
    await user.click(screen.getByRole('button', { name: 'Ban' }))
    await waitFor(() => expect(bans).toEqual([{ userId: 'u-runner' }]))
    await user.click(screen.getByRole('button', { name: 'Unban banned@example.com' }))
    await waitFor(() => expect(unbans).toEqual([{ userId: 'u-banned' }]))
  })

  it('shows an error when an action fails', async () => {
    server.use(
      http.post('/api/auth/admin/ban-user', () =>
        HttpResponse.json({ message: 'Not allowed' }, { status: 403 }),
      ),
    )
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Ban runner@example.com' }))
    await user.click(screen.getByRole('button', { name: 'Ban' }))
    expect(await screen.findByText('Not allowed')).toBeInTheDocument()
  })

  it('shows an error when users cannot be loaded', async () => {
    server.use(
      http.get('/api/auth/admin/list-users', () =>
        HttpResponse.json({ message: 'Forbidden' }, { status: 403 }),
      ),
    )
    mockSession(adminUser)
    renderWithProviders(<AdminPage />, '/admin')
    expect(await screen.findByText(/could not load users/i)).toBeInTheDocument()
  })
})
