import { createMiddleware } from 'hono/factory'
import { isAdmin } from '@shared/roles'
import type { Auth, AuthSession } from './auth'

export type AppVariables = {
  user: AuthSession['user']
  session: AuthSession['session']
}

/** Rejects the request with 401 unless there is a valid session. */
export function requireSession(auth: Pick<Auth, 'api'>) {
  return createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
    const result = await auth.api.getSession({ headers: c.req.raw.headers })
    if (!result) return c.json({ error: 'Unauthorized' }, 401)
    c.set('user', result.user)
    c.set('session', result.session)
    await next()
  })
}

/** Must run after requireSession. Rejects with 403 unless the user is an admin. */
export const requireAdmin = createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
  if (!isAdmin(c.get('user').role)) return c.json({ error: 'Forbidden' }, 403)
  await next()
})
