import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api'
import { passkey } from '@better-auth/passkey'
import { admin, emailOTP, magicLink } from 'better-auth/plugins'
import { count, eq } from 'drizzle-orm'
import { validateName } from '@shared/profile'
import { isAdmin, ROLES } from '@shared/roles'
import type { Database } from './db/client'
import { authSchema, user as userTable } from './db/schema'
import type { Mailer } from './mail/mailer'
import {
  changeEmailConfirmationEmail,
  deleteAccountEmail,
  magicLinkEmail,
  verifyNewEmailEmail,
} from './mail/templates'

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

export const LAST_ADMIN_MESSAGE =
  'You are the only admin. Make another user admin before deleting your account.'

/** Throws if deleting this user would leave the app without an admin. */
async function assertNotLastAdmin(db: Database, u: { role?: unknown }) {
  if (typeof u.role !== 'string' || !isAdmin(u.role)) return
  const [admins] = await db
    .select({ value: count() })
    .from(userTable)
    .where(eq(userTable.role, ROLES.admin))
  if ((admins?.value ?? 0) <= 1) {
    throw new APIError('BAD_REQUEST', { message: LAST_ADMIN_MESSAGE })
  }
}

export function createAuth(deps: AuthDeps) {
  const origin = new URL(deps.baseURL)
  const auth = betterAuth({
    appName: 'Running Planner',
    secret: deps.secret,
    baseURL: deps.baseURL,
    basePath: '/api/auth',
    trustedOrigins: deps.trustedOrigins ?? [deps.baseURL],
    database: drizzleAdapter(deps.db, { provider: 'pg', schema: authSchema }),
    // Passwordless: magic link (+ the 6-digit code in the same email) and passkeys.
    emailAndPassword: { enabled: false },
    // Codes are only created together with a magic link (see sendMagicLink below),
    // so the plugin's own "send me a code" endpoint is switched off.
    disabledPaths: ['/email-otp/send-verification-otp'],
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: deps.disableRateLimit ? { enabled: false } : undefined,
    user: {
      // Two steps: approve from the current address, then verify the new one.
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
          await deps.mailer.send(changeEmailConfirmationEmail(user.email, newEmail, url))
        },
      },
      deleteUser: {
        enabled: true,
        sendDeleteAccountVerification: async ({ user, url }) => {
          await deps.mailer.send(deleteAccountEmail(user.email, url))
        },
        beforeDelete: (u) => assertNotLastAdmin(deps.db, u as { role?: string | null }),
      },
    },
    // Only used for the second step of an email change (magic-link users are verified).
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        await deps.mailer.send(verifyNewEmailEmail(user.email, url))
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/update-user' && ctx.body && 'name' in ctx.body) {
          const result = validateName(ctx.body.name)
          if (!result.ok) throw new APIError('BAD_REQUEST', { message: result.error })
          return { context: { body: { ...ctx.body, name: result.name } } }
        }
        if (ctx.path === '/delete-user') {
          // Fail early, before the confirmation email is sent.
          const session = await getSessionFromCtx(ctx)
          if (session) await assertNotLastAdmin(deps.db, session.user as { role?: unknown })
        }
      }),
    },
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_EXPIRES_IN_SECONDS,
        disableSignUp: !deps.allowSignup,
        storeToken: 'hashed',
        sendMagicLink: async ({ email, url }) => {
          // The same email carries a 6-digit code, for signing in on another device.
          // The link and the code are independent: using one does not invalidate the
          // other. Both expire after 15 minutes and the code allows only 3 attempts.
          const code = await auth.api.createVerificationOTP({ body: { email, type: 'sign-in' } })
          await deps.mailer.send(
            magicLinkEmail(email, url, code, MAGIC_LINK_EXPIRES_IN_SECONDS / 60),
          )
        },
      }),
      emailOTP({
        otpLength: 6,
        expiresIn: MAGIC_LINK_EXPIRES_IN_SECONDS,
        allowedAttempts: 3,
        storeOTP: 'hashed',
        disableSignUp: !deps.allowSignup,
        sendVerificationOTP: () => {
          throw new APIError('NOT_FOUND', { message: 'Request a sign-in link instead.' })
        },
      }),
      passkey({ rpID: origin.hostname, rpName: 'Running Planner', origin: origin.origin }),
      admin({ defaultRole: ROLES.user, adminRoles: [ROLES.admin] }),
    ],
  })
  return auth
}

export type Auth = ReturnType<typeof createAuth>
export type AuthSession = NonNullable<Awaited<ReturnType<Auth['api']['getSession']>>>
