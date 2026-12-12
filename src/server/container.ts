import { createAuth } from './auth'
import { createDb } from './db/client'
import { loadEnv, type Env } from './env'
import { SmtpMailer } from './mail/smtp-mailer'

/** Wires real dependencies from environment variables. */
export function buildContainer(env: Env = loadEnv()) {
  const { db, pool } = createDb(env.DATABASE_URL)
  const mailer = new SmtpMailer({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.MAIL_FROM,
  })
  const auth = createAuth({
    db,
    mailer,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    allowSignup: env.ALLOW_SIGNUP,
    disableRateLimit: env.NODE_ENV !== 'production',
  })
  return { env, db, pool, mailer, auth }
}
