import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { LAST_ADMIN_MESSAGE } from './auth'
import { seedUsers } from './seed'
import { createTestContext, dbAvailable, extractLink, type TestContext } from './test/context'

describe.skipIf(!dbAvailable)('profile settings (integration)', () => {
  let ctx: TestContext

  beforeAll(async () => {
    ctx = await createTestContext()
  })
  afterAll(() => ctx?.close())
  beforeEach(() => ctx.reset())

  const me = async (cookie: string) => {
    const res = await ctx.request('/api/me', { headers: { cookie } })
    return res.status === 200
      ? ((await res.json()) as { user: { name: string; email: string } }).user
      : null
  }

  const post = (path: string, cookie: string, body: unknown = {}) =>
    ctx.request(path, { method: 'POST', headers: { cookie }, body: JSON.stringify(body) })

  /** Follows an emailed link with the given cookie; returns the response. */
  const follow = (text: string, cookie: string) => {
    const link = extractLink(text)
    return ctx.request(link.pathname + link.search, { headers: { cookie }, redirect: 'manual' })
  }

  describe('name', () => {
    it('gives self-signups an empty name', async () => {
      const cookie = await ctx.signIn('new@example.com')
      expect((await me(cookie))?.name).toBe('')
    })

    it('updates and trims the name', async () => {
      const cookie = await ctx.signIn('new@example.com')
      const res = await post('/api/auth/update-user', cookie, { name: '  Ada Lovelace ' })
      expect(res.status).toBe(200)
      expect((await me(cookie))?.name).toBe('Ada Lovelace')
    })

    it.each([[''], ['   '], ['a'.repeat(51)]])('rejects the invalid name %j', async (name) => {
      const cookie = await ctx.signIn('new@example.com')
      await post('/api/auth/update-user', cookie, { name: 'Before' })
      const res = await post('/api/auth/update-user', cookie, { name })
      expect(res.status).toBe(400)
      expect((await me(cookie))?.name).toBe('Before')
    })

    it('does not let users change their role through update-user', async () => {
      const cookie = await ctx.signIn('new@example.com')
      await post('/api/auth/update-user', cookie, { name: 'X', role: 'admin' })
      const res = await ctx.request('/api/me', { headers: { cookie } })
      expect(await res.json()).toMatchObject({ user: { role: 'user' } })
    })
  })

  describe('email change', () => {
    it('needs approval from the old address, then verification of the new one', async () => {
      const cookie = await ctx.signIn('old@example.com')
      const res = await post('/api/auth/change-email', cookie, {
        newEmail: 'New@Example.com',
        callbackURL: '/settings?email=changed',
      })
      expect(res.status).toBe(200)

      // Step 1: confirmation goes to the current address, nothing changed yet
      const confirmation = ctx.mailer.lastTo('old@example.com')
      expect(confirmation?.subject).toMatch(/confirm/i)
      expect(confirmation?.text).toContain('new@example.com')
      expect(ctx.mailer.lastTo('new@example.com')).toBeUndefined()
      expect((await me(cookie))?.email).toBe('old@example.com')

      // Step 2: approving sends a verification link to the new address
      await follow(confirmation!.text, cookie)
      const verification = ctx.mailer.lastTo('new@example.com')
      expect(verification?.subject).toMatch(/verify/i)
      expect((await me(cookie))?.email).toBe('old@example.com')

      // Step 3: verifying switches the address and redirects to the callback
      const done = await follow(verification!.text, cookie)
      expect(done.headers.get('location')).toMatch(/\/settings\?email=changed$/)
      const updatedCookie = [cookie, ...done.headers.getSetCookie().map((c) => c.split(';')[0])]
        .filter(Boolean)
        .join('; ')
      expect((await me(updatedCookie))?.email).toBe('new@example.com')

      // The new address signs in to the same account
      const newCookie = await ctx.signIn('new@example.com')
      expect((await me(newCookie))?.email).toBe('new@example.com')
      expect(await ctx.db.query.user.findMany()).toHaveLength(1)
    })

    it('does not leak whether the new address is taken, and sends no mail', async () => {
      await seedUsers(ctx.auth, ctx.db, [{ email: 'taken@example.com', name: 'T', role: 'user' }])
      const cookie = await ctx.signIn('me@example.com')
      ctx.mailer.clear()
      const res = await post('/api/auth/change-email', cookie, { newEmail: 'taken@example.com' })
      expect(res.status).toBe(200)
      expect(ctx.mailer.sent).toHaveLength(0)
    })
  })

  describe('sessions', () => {
    it('signs out other devices but keeps the current one', async () => {
      const first = await ctx.signIn('multi@example.com')
      const second = await ctx.signIn('multi@example.com')
      const list = await ctx.request('/api/auth/list-sessions', { headers: { cookie: first } })
      expect((await list.json()) as unknown[]).toHaveLength(2)

      expect((await post('/api/auth/revoke-other-sessions', first)).status).toBe(200)
      expect(await me(first)).not.toBeNull()
      expect(await me(second)).toBeNull()
    })
  })

  describe('account deletion', () => {
    it('deletes the account after the emailed link is followed', async () => {
      const cookie = await ctx.signIn('gone@example.com')
      const res = await post('/api/auth/delete-user', cookie, { callbackURL: '/?deleted=1' })
      expect(res.status).toBe(200)
      expect(await me(cookie)).not.toBeNull()

      const mail = ctx.mailer.lastTo('gone@example.com')
      expect(mail?.subject).toMatch(/delet/i)
      const done = await follow(mail!.text, cookie)
      expect(done.headers.get('location')).toMatch(/\/\?deleted=1$/)
      expect(await me(cookie)).toBeNull()
      expect(await ctx.db.query.user.findMany()).toHaveLength(0)
    })

    it('does not let the last admin delete their account', async () => {
      await seedUsers(ctx.auth, ctx.db, [{ email: 'admin@example.com', name: 'A', role: 'admin' }])
      const cookie = await ctx.signIn('admin@example.com')
      ctx.mailer.clear()
      const res = await post('/api/auth/delete-user', cookie, {})
      expect(res.status).toBe(400)
      expect(await res.json()).toMatchObject({ message: LAST_ADMIN_MESSAGE })
      expect(ctx.mailer.sent).toHaveLength(0)
    })

    it('lets an admin delete their account when another admin exists', async () => {
      await seedUsers(ctx.auth, ctx.db, [
        { email: 'a1@example.com', name: 'A1', role: 'admin' },
        { email: 'a2@example.com', name: 'A2', role: 'admin' },
      ])
      const cookie = await ctx.signIn('a1@example.com')
      expect((await post('/api/auth/delete-user', cookie, {})).status).toBe(200)
      await follow(ctx.mailer.lastTo('a1@example.com')!.text, cookie)
      expect(await me(cookie)).toBeNull()
    })

    it('re-checks the last-admin rule when the link is followed', async () => {
      await seedUsers(ctx.auth, ctx.db, [
        { email: 'a1@example.com', name: 'A1', role: 'admin' },
        { email: 'a2@example.com', name: 'A2', role: 'admin' },
      ])
      const a1 = await ctx.signIn('a1@example.com')
      const a2 = await ctx.signIn('a2@example.com')
      await post('/api/auth/delete-user', a1, {})
      await post('/api/auth/delete-user', a2, {})
      await follow(ctx.mailer.lastTo('a1@example.com')!.text, a1)
      await follow(ctx.mailer.lastTo('a2@example.com')!.text, a2)
      expect(await me(a2)).not.toBeNull()
      expect(await ctx.db.query.user.findMany()).toHaveLength(1)
    })
  })
})
