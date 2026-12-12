import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@client/test/msw-server'
import { adminApi } from './admin-api'

describe('adminApi', () => {
  it('lists users', async () => {
    const users = await adminApi.listUsers()
    expect(users.map((u) => u.email)).toContain('runner@example.com')
  })

  it('creates a user without a password', async () => {
    let body: unknown
    server.use(
      http.post('/api/auth/admin/create-user', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ user: { id: 'x' } })
      }),
    )
    await adminApi.createUser({ email: 'new@example.com', name: 'New', role: 'user' })
    expect(body).toEqual({ email: 'new@example.com', name: 'New', role: 'user' })
  })

  it.each([
    ['removeUser', '/api/auth/admin/remove-user', () => adminApi.removeUser('u1')],
    ['setRole', '/api/auth/admin/set-role', () => adminApi.setRole('u1', 'admin')],
    ['ban', '/api/auth/admin/ban-user', () => adminApi.ban('u1')],
    ['unban', '/api/auth/admin/unban-user', () => adminApi.unban('u1')],
  ])('%s posts the user id', async (_name, path, call) => {
    let body: Record<string, unknown> = {}
    server.use(
      http.post(path, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ success: true })
      }),
    )
    await call()
    expect(body.userId).toBe('u1')
  })

  it('throws the server error message', async () => {
    server.use(
      http.post('/api/auth/admin/remove-user', () =>
        HttpResponse.json({ message: 'You cannot remove yourself' }, { status: 400 }),
      ),
    )
    await expect(adminApi.removeUser('u1')).rejects.toThrow('You cannot remove yourself')
  })

  it('fetches the overview', async () => {
    await expect(adminApi.overview()).resolves.toEqual({ users: 3, admins: 1, banned: 1 })
  })
})
