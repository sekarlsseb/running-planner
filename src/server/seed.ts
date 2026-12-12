import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { ROLES, type Role } from '@shared/roles'
import type { Auth } from './auth'
import type { Database } from './db/client'
import { user } from './db/schema'

export interface SeedAccount {
  email: string
  name: string
  role: Role
}

export type SeedResult = { email: string; status: 'created' | 'exists' }[]

/** Creates the given accounts if they don't exist. Safe to run repeatedly. */
export async function seedUsers(
  auth: Pick<Auth, 'api'>,
  db: Database,
  accounts: SeedAccount[],
): Promise<SeedResult> {
  const result: SeedResult = []
  for (const account of accounts) {
    const email = account.email.toLowerCase()
    const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, email))
    if (existing.length > 0) {
      result.push({ email, status: 'exists' })
      continue
    }
    // Called server-side without headers, so no admin session is required.
    // No password: these accounts sign in with a magic link.
    await auth.api.createUser({ body: { email, name: account.name, role: account.role } })
    result.push({ email, status: 'created' })
  }
  return result
}

export function defaultSeedAccounts(adminEmail: string, userEmail: string): SeedAccount[] {
  return [
    { email: adminEmail, name: 'Admin', role: ROLES.admin },
    { email: userEmail, name: 'Runner', role: ROLES.user },
  ]
}

/* c8 ignore start */
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { buildContainer } = await import('./container')
  const { env, auth, db, pool } = buildContainer()
  try {
    const result = await seedUsers(
      auth,
      db,
      defaultSeedAccounts(env.SEED_ADMIN_EMAIL, env.SEED_USER_EMAIL),
    )
    for (const r of result) console.log(`${r.status.padEnd(7)} ${r.email}`)
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}
/* c8 ignore stop */
