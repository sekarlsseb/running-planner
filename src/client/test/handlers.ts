import { http, HttpResponse } from 'msw'
import { userList } from './fixtures'

/** Default happy-path handlers. Override per test with server.use(...). */
export const handlers = [
  http.get('/api/auth/get-session', () => HttpResponse.json(null)),
  http.post('/api/auth/sign-in/magic-link', () => HttpResponse.json({ status: true })),
  http.post('/api/auth/sign-in/email-otp', () =>
    HttpResponse.json({ token: 't', user: { id: 'u1' } }),
  ),
  http.get('/api/auth/passkey/list-user-passkeys', () => HttpResponse.json([])),
  http.post('/api/auth/passkey/delete-passkey', () => HttpResponse.json({ status: true })),
  http.post('/api/auth/sign-out', () => HttpResponse.json({ success: true })),
  http.post('/api/auth/update-user', () => HttpResponse.json({ status: true })),
  http.post('/api/auth/change-email', () => HttpResponse.json({ status: true })),
  http.get('/api/auth/list-sessions', () =>
    HttpResponse.json([
      { id: 's1', token: 't1', userAgent: 'Firefox', createdAt: '2026-01-01' },
      { id: 's2', token: 't2', userAgent: 'Safari', createdAt: '2026-01-02' },
    ]),
  ),
  http.post('/api/auth/revoke-other-sessions', () => HttpResponse.json({ status: true })),
  http.post('/api/auth/delete-user', () =>
    HttpResponse.json({ success: true, message: 'Verification email sent' }),
  ),
  http.get('/api/admin/overview', () => HttpResponse.json({ users: 3, admins: 1, banned: 1 })),
  http.get('/api/auth/admin/list-users', () =>
    HttpResponse.json({ users: userList(), total: 3, limit: 200, offset: 0 }),
  ),
  http.post('/api/auth/admin/create-user', async ({ request }) => {
    const body = (await request.json()) as { email: string; name: string; role: string }
    return HttpResponse.json({ user: { id: 'u-new', ...body, banned: false } })
  }),
  http.post('/api/auth/admin/remove-user', () => HttpResponse.json({ success: true })),
  http.post('/api/auth/admin/set-role', () => HttpResponse.json({ user: {} })),
  http.post('/api/auth/admin/ban-user', () => HttpResponse.json({ user: {} })),
  http.post('/api/auth/admin/unban-user', () => HttpResponse.json({ user: {} })),
]
