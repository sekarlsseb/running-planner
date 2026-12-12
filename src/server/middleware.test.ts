import { Hono } from 'hono'
import { describe, expect, it, vi } from 'vitest'
import type { Auth } from './auth'
import { requireAdmin, requireSession, type AppVariables } from './middleware'

function appWith(session: unknown) {
  const auth = { api: { getSession: vi.fn().mockResolvedValue(session) } } as unknown as Auth
  const app = new Hono<{ Variables: AppVariables }>()
  app.get('/me', requireSession(auth), (c) => c.json({ id: c.get('user').id }))
  app.get('/admin', requireSession(auth), requireAdmin, (c) => c.text('ok'))
  return { app, auth }
}

const session = (role: string | null) => ({ user: { id: 'u1', role }, session: { id: 's1' } })

describe('requireSession', () => {
  it('returns 401 without a session', async () => {
    const { app } = appWith(null)
    const res = await app.request('/me')
    expect(res.status).toBe(401)
  })

  it('passes the user on and forwards request headers', async () => {
    const { app, auth } = appWith(session('user'))
    const res = await app.request('/me', { headers: { cookie: 'a=b' } })
    expect(await res.json()).toEqual({ id: 'u1' })
    const headers = vi.mocked(auth.api.getSession).mock.calls[0]?.[0]?.headers as Headers
    expect(headers.get('cookie')).toBe('a=b')
  })
})

describe('requireAdmin', () => {
  it.each([['user'], [null]])('returns 403 for role %s', async (role) => {
    const { app } = appWith(session(role))
    expect((await app.request('/admin')).status).toBe(403)
  })

  it('allows admins', async () => {
    const { app } = appWith(session('admin'))
    expect((await app.request('/admin')).status).toBe(200)
  })
})
