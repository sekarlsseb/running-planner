import { http, HttpResponse } from 'msw'
import { userList } from './fixtures'

/** Default happy-path handlers. Override per test with server.use(...). */
export const handlers = [
  http.get('/api/auth/get-session', () => HttpResponse.json(null)),
  http.post('/api/auth/sign-in/magic-link', () => HttpResponse.json({ status: true })),
  http.post('/api/auth/sign-out', () => HttpResponse.json({ success: true })),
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
