import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { defaultSeedAccounts, seedUsers } from './seed'
import { createTestContext, dbAvailable, type TestContext } from './test/context'

describe('defaultSeedAccounts', () => {
  it('creates one admin and one regular user', () => {
    expect(defaultSeedAccounts('a@x.co', 'u@x.co')).toEqual([
      { email: 'a@x.co', name: 'Admin', role: 'admin' },
      { email: 'u@x.co', name: 'Runner', role: 'user' },
    ])
  })
})

describe.skipIf(!dbAvailable)('seedUsers (integration)', () => {
  let ctx: TestContext

  beforeAll(async () => {
    ctx = await createTestContext()
  })
  afterAll(() => ctx?.close())
  beforeEach(() => ctx.reset())

  it('creates the accounts with roles and no password', async () => {
    const result = await seedUsers(ctx.auth, ctx.db, defaultSeedAccounts('Admin@X.co', 'u@x.co'))
    expect(result).toEqual([
      { email: 'admin@x.co', status: 'created' },
      { email: 'u@x.co', status: 'created' },
    ])
    const users = await ctx.db.query.user.findMany()
    expect(users.map((u) => [u.email, u.role]).sort()).toEqual([
      ['admin@x.co', 'admin'],
      ['u@x.co', 'user'],
    ])
    const accounts = await ctx.db.query.account.findMany()
    expect(accounts.filter((a) => a.password)).toHaveLength(0)
  })

  it('is idempotent', async () => {
    const accounts = defaultSeedAccounts('a@x.co', 'u@x.co')
    await seedUsers(ctx.auth, ctx.db, accounts)
    const second = await seedUsers(ctx.auth, ctx.db, accounts)
    expect(second.every((r) => r.status === 'exists')).toBe(true)
    expect(await ctx.db.query.user.findMany()).toHaveLength(2)
  })
})
