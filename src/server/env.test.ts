import { describe, expect, it } from 'vitest'
import { loadEnv } from './env'

const base = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:5173',
}

describe('loadEnv', () => {
  it('applies defaults', () => {
    const env = loadEnv(base)
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      API_PORT: 3000,
      SMTP_HOST: 'localhost',
      SMTP_PORT: 1025,
      SMTP_SECURE: false,
      ALLOW_SIGNUP: true,
      SEED_ADMIN_EMAIL: 'admin@running-planner.local',
    })
    expect(env.SMTP_USER).toBeUndefined()
  })

  it('parses booleans and numbers', () => {
    const env = loadEnv({
      ...base,
      API_PORT: '8080',
      ALLOW_SIGNUP: 'false',
      SMTP_SECURE: '1',
      SMTP_USER: 'me',
    })
    expect(env.API_PORT).toBe(8080)
    expect(env.ALLOW_SIGNUP).toBe(false)
    expect(env.SMTP_SECURE).toBe(true)
    expect(env.SMTP_USER).toBe('me')
  })

  it('reports all invalid values', () => {
    expect(() =>
      loadEnv({ DATABASE_URL: 'mysql://x', BETTER_AUTH_SECRET: 'short', BETTER_AUTH_URL: 'nope' }),
    ).toThrow(/DATABASE_URL[\s\S]*BETTER_AUTH_SECRET[\s\S]*BETTER_AUTH_URL/)
  })
})
