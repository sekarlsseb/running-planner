import pg from 'pg'
import { sql } from 'drizzle-orm'
import { createApp } from '../app'
import { createAuth } from '../auth'
import { createDb } from '../db/client'
import { runMigrations } from '../db/migrate'
import { MemoryMailer } from '../mail/memory-mailer'

export const TEST_ORIGIN = 'http://localhost:3000'
export const testDbUrl = process.env.TEST_DATABASE_URL

async function canConnect(url: string | undefined): Promise<boolean> {
  if (!url) return false
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 2000 })
  try {
    await client.connect()
    return true
  } catch {
    return false
  } finally {
    await client.end().catch(() => undefined)
  }
}

/** True when the integration test database is reachable. Tests are skipped otherwise. */
export const dbAvailable = await canConnect(testDbUrl)
if (!dbAvailable) {
  console.warn(
    '\n⚠ Skipping database integration tests: TEST_DATABASE_URL is not set or not reachable.\n',
  )
}

export async function createTestContext(opts: { allowSignup?: boolean } = {}) {
  const url = testDbUrl as string
  await runMigrations(url)
  const { db, pool } = createDb(url)
  const mailer = new MemoryMailer()
  const auth = createAuth({
    db,
    mailer,
    secret: 'test-secret-test-secret-test-secret-123',
    baseURL: TEST_ORIGIN,
    allowSignup: opts.allowSignup ?? true,
    disableRateLimit: true,
  })
  const app = createApp({ auth, db })

  const reset = async () => {
    await db.execute(sql`TRUNCATE "verification", "session", "account", "user" CASCADE`)
    mailer.clear()
  }

  const request = (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers)
    headers.set('origin', TEST_ORIGIN)
    if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json')
    return app.request(`${TEST_ORIGIN}${path}`, { ...init, headers })
  }

  /** Requests a magic link, follows it, and returns the session cookie header. */
  const signIn = async (email: string): Promise<string> => {
    const res = await request('/api/auth/sign-in/magic-link', {
      method: 'POST',
      body: JSON.stringify({ email, callbackURL: '/app' }),
    })
    if (res.status !== 200) throw new Error(`magic link request failed: ${res.status}`)
    const message = mailer.lastTo(email)
    if (!message) throw new Error(`no email sent to ${email}`)
    const link = extractLink(message.text)
    const verify = await request(link.pathname + link.search, { redirect: 'manual' })
    const cookies = verify.headers.getSetCookie()
    const cookie = cookies.map((c) => c.split(';')[0]).join('; ')
    if (!cookie.includes('session_token')) {
      throw new Error(
        `no session cookie (status ${verify.status}, location ${verify.headers.get('location')})`,
      )
    }
    return cookie
  }

  return { db, pool, mailer, auth, app, reset, request, signIn, close: () => pool.end() }
}

export function extractLink(text: string): URL {
  const match = text.match(/https?:\/\/\S+/)
  if (!match) throw new Error('no link in email')
  return new URL(match[0])
}

/** The 6-digit sign-in code from a sign-in email ("123 456" → "123456"). */
export function extractCode(text: string): string {
  const match = text.match(/\b(\d{3}) (\d{3})\b/)
  if (!match) throw new Error('no code in email')
  return match[1]! + match[2]!
}

export type TestContext = Awaited<ReturnType<typeof createTestContext>>
