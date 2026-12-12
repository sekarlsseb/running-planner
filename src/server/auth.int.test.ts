import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { seedUsers } from './seed'
import { createTestContext, dbAvailable, extractLink, type TestContext } from './test/context'

describe.skipIf(!dbAvailable)('magic link authentication (integration)', () => {
  let ctx: TestContext

  beforeAll(async () => {
    ctx = await createTestContext()
  })
  afterAll(() => ctx?.close())
  beforeEach(() => ctx.reset())

  it('sends a magic link email', async () => {
    const res = await ctx.request('/api/auth/sign-in/magic-link', {
      method: 'POST',
      body: JSON.stringify({ email: 'runner@example.com', callbackURL: '/app' }),
    })
    expect(res.status).toBe(200)
    const mail = ctx.mailer.lastTo('runner@example.com')
    expect(mail?.subject).toMatch(/sign in/i)
    expect(extractLink(mail!.text).pathname).toBe('/api/auth/magic-link/verify')
  })

  it('signs in a new user via the link and creates the account', async () => {
    const cookie = await ctx.signIn('new@example.com')
    const me = await ctx.request('/api/me', { headers: { cookie } })
    expect(me.status).toBe(200)
    expect(await me.json()).toMatchObject({ user: { email: 'new@example.com', role: 'user' } })
  })

  it('redirects to the callback URL after verifying', async () => {
    await ctx.request('/api/auth/sign-in/magic-link', {
      method: 'POST',
      body: JSON.stringify({ email: 'r@example.com', callbackURL: '/app' }),
    })
    const link = extractLink(ctx.mailer.lastTo('r@example.com')!.text)
    const res = await ctx.request(link.pathname + link.search, { redirect: 'manual' })
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toMatch(/\/app$/)
  })

  it('rejects a link that was already used', async () => {
    await ctx.request('/api/auth/sign-in/magic-link', {
      method: 'POST',
      body: JSON.stringify({
        email: 'once@example.com',
        callbackURL: '/app',
        errorCallbackURL: '/sign-in',
      }),
    })
    const link = extractLink(ctx.mailer.lastTo('once@example.com')!.text)
    await ctx.request(link.pathname + link.search, { redirect: 'manual' })
    const second = await ctx.request(link.pathname + link.search, { redirect: 'manual' })
    expect(second.headers.get('location')).toMatch(/error=/)
    expect(second.headers.getSetCookie().join()).not.toContain('session_token=')
  })

  it('rejects a forged token', async () => {
    const res = await ctx.request(
      '/api/auth/magic-link/verify?token=forged&callbackURL=/app&errorCallbackURL=/sign-in',
      { redirect: 'manual' },
    )
    expect(res.headers.get('location')).toMatch(/error=/)
  })

  it('does not allow password sign-in', async () => {
    const res = await ctx.request('/api/auth/sign-in/email', {
      method: 'POST',
      body: JSON.stringify({ email: 'a@b.co', password: 'changeme' }),
    })
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('signs out', async () => {
    const cookie = await ctx.signIn('bye@example.com')
    const out = await ctx.request('/api/auth/sign-out', {
      method: 'POST',
      headers: { cookie },
      body: '{}',
    })
    expect(out.status).toBe(200)
    expect((await ctx.request('/api/me', { headers: { cookie } })).status).toBe(401)
  })

  describe('admin access', () => {
    let adminCookie: string
    let userCookie: string

    beforeEach(async () => {
      await seedUsers(ctx.auth, ctx.db, [
        { email: 'admin@example.com', name: 'Admin', role: 'admin' },
        { email: 'user@example.com', name: 'User', role: 'user' },
      ])
      adminCookie = await ctx.signIn('admin@example.com')
      userCookie = await ctx.signIn('user@example.com')
    })

    it('gives admins the overview', async () => {
      const res = await ctx.request('/api/admin/overview', { headers: { cookie: adminCookie } })
      expect(await res.json()).toEqual({ users: 2, admins: 1, banned: 0 })
    })

    it('forbids regular users from admin endpoints', async () => {
      expect(
        (await ctx.request('/api/admin/overview', { headers: { cookie: userCookie } })).status,
      ).toBe(403)
      const list = await ctx.request('/api/auth/admin/list-users', {
        headers: { cookie: userCookie },
      })
      expect(list.status).toBe(403)
      const create = await ctx.request('/api/auth/admin/create-user', {
        method: 'POST',
        headers: { cookie: userCookie },
        body: JSON.stringify({ email: 'x@example.com', name: 'X', role: 'admin' }),
      })
      expect(create.status).toBe(403)
    })

    it('lets admins create, ban and remove users', async () => {
      const headers = { cookie: adminCookie }
      const created = await ctx.request('/api/auth/admin/create-user', {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: 'added@example.com', name: 'Added', role: 'user' }),
      })
      expect(created.status).toBe(200)
      const { user } = (await created.json()) as { user: { id: string } }

      // The new user can sign in with a magic link (no password needed)
      const addedCookie = await ctx.signIn('added@example.com')
      expect((await ctx.request('/api/me', { headers: { cookie: addedCookie } })).status).toBe(200)

      const ban = await ctx.request('/api/auth/admin/ban-user', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId: user.id }),
      })
      expect(ban.status).toBe(200)
      // Banning revokes their sessions
      expect((await ctx.request('/api/me', { headers: { cookie: addedCookie } })).status).toBe(401)

      const removed = await ctx.request('/api/auth/admin/remove-user', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId: user.id }),
      })
      expect(removed.status).toBe(200)
      const list = await ctx.request('/api/auth/admin/list-users', { headers })
      const body = (await list.json()) as { users: { email: string }[] }
      expect(body.users.map((u) => u.email).sort()).toEqual([
        'admin@example.com',
        'user@example.com',
      ])
    })
  })
})

describe.skipIf(!dbAvailable)('sign-up disabled (integration)', () => {
  let ctx: TestContext

  beforeAll(async () => {
    ctx = await createTestContext({ allowSignup: false })
  })
  afterAll(() => ctx?.close())
  beforeEach(() => ctx.reset())

  it('does not create accounts for unknown emails', async () => {
    await expect(ctx.signIn('stranger@example.com')).rejects.toThrow()
    const rows = await ctx.db.query.user.findMany()
    expect(rows).toHaveLength(0)
  })

  it('still lets existing users sign in', async () => {
    await seedUsers(ctx.auth, ctx.db, [{ email: 'known@example.com', name: 'Known', role: 'user' }])
    await expect(ctx.signIn('known@example.com')).resolves.toContain('session_token')
  })
})
