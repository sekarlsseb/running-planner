import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin, magicLink } from 'better-auth/plugins'
import { ROLES } from '@shared/roles'
import type { Database } from './db/client'
import { authSchema } from './db/schema'
import type { Mailer } from './mail/mailer'
import { magicLinkEmail } from './mail/templates'

export const MAGIC_LINK_EXPIRES_IN_SECONDS = 15 * 60

export interface AuthDeps {
  db: Database
  mailer: Mailer
  secret: string
  baseURL: string
  allowSignup: boolean
  trustedOrigins?: string[]
  /** Disable rate limiting (tests). */
  disableRateLimit?: boolean
}

export function createAuth(deps: AuthDeps) {
  return betterAuth({
    appName: 'Running Planner',
    secret: deps.secret,
    baseURL: deps.baseURL,
    basePath: '/api/auth',
    trustedOrigins: deps.trustedOrigins ?? [deps.baseURL],
    database: drizzleAdapter(deps.db, { provider: 'pg', schema: authSchema }),
    // Magic link is the only way to sign in: no email/password provider.
    emailAndPassword: { enabled: false },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: deps.disableRateLimit ? { enabled: false } : undefined,
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_EXPIRES_IN_SECONDS,
        disableSignUp: !deps.allowSignup,
        storeToken: 'hashed',
        sendMagicLink: async ({ email, url }) => {
          await deps.mailer.send(magicLinkEmail(email, url, MAGIC_LINK_EXPIRES_IN_SECONDS / 60))
        },
      }),
      admin({ defaultRole: ROLES.user, adminRoles: [ROLES.admin] }),
    ],
  })
}

export type Auth = ReturnType<typeof createAuth>
export type AuthSession = NonNullable<Awaited<ReturnType<Auth['api']['getSession']>>>
