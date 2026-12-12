import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { count, eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import { ROLES } from '@shared/roles'
import type { Auth } from './auth'
import type { Database } from './db/client'
import { user } from './db/schema'
import { requireAdmin, requireSession, type AppVariables } from './middleware'

export interface AppDeps {
  auth: Auth
  db: Database
  /** Directory with the built client (production). Omit in dev; Vite serves the client. */
  staticDir?: string
  log?: boolean
}

export function createApp({ auth, db, staticDir, log = false }: AppDeps) {
  const app = new Hono<{ Variables: AppVariables }>()

  if (log) app.use(logger())
  app.use(secureHeaders())

  app.get('/api/health', (c) => c.json({ status: 'ok' }))

  // Better Auth: magic link, session, sign-out, admin endpoints (/api/auth/admin/*)
  app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw))

  const authed = requireSession(auth)

  app.get('/api/me', authed, (c) => {
    const u = c.get('user')
    return c.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role ?? ROLES.user } })
  })

  app.get('/api/admin/overview', authed, requireAdmin, async (c) => {
    const [total] = await db.select({ value: count() }).from(user)
    const [admins] = await db
      .select({ value: count() })
      .from(user)
      .where(eq(user.role, ROLES.admin))
    const [banned] = await db.select({ value: count() }).from(user).where(eq(user.banned, true))
    return c.json({
      users: total?.value ?? 0,
      admins: admins?.value ?? 0,
      banned: banned?.value ?? 0,
    })
  })

  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

  if (staticDir) {
    const root = path.relative(process.cwd(), staticDir)
    app.use('/*', serveStatic({ root }))
    // SPA fallback: unknown non-API routes return index.html
    app.get('*', async (c) => c.html(await readFile(path.join(staticDir, 'index.html'), 'utf8')))
  }

  return app
}

export type App = ReturnType<typeof createApp>
