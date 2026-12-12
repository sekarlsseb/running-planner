import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createApp } from './app'
import type { Auth } from './auth'
import type { Database } from './db/client'

const fakeAuth = {
  handler: vi.fn(async () => new Response('auth', { status: 200 })),
  api: { getSession: vi.fn().mockResolvedValue(null) },
} as unknown as Auth
const fakeDb = {} as Database

describe('createApp (no database)', () => {
  const app = createApp({ auth: fakeAuth, db: fakeDb })

  it('reports health', async () => {
    const res = await app.request('/api/health')
    expect(await res.json()).toEqual({ status: 'ok' })
  })

  it('sets security headers', async () => {
    const res = await app.request('/api/health')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('forwards /api/auth/* to Better Auth', async () => {
    const res = await app.request('/api/auth/get-session')
    expect(await res.text()).toBe('auth')
    expect(fakeAuth.handler).toHaveBeenCalled()
  })

  it('returns JSON 404 for unknown API routes', async () => {
    const res = await app.request('/api/nope')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Not found' })
  })

  it('protects /api/me and /api/admin/*', async () => {
    expect((await app.request('/api/me')).status).toBe(401)
    expect((await app.request('/api/admin/overview')).status).toBe(401)
  })

  it('does not serve the client without a static dir', async () => {
    expect((await app.request('/app')).status).toBe(404)
  })
})

describe('createApp static serving', () => {
  let dir: string

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'rp-static-'))
    await writeFile(path.join(dir, 'index.html'), '<div id="root">spa</div>')
    await writeFile(path.join(dir, 'app.js'), 'console.log(1)')
  })
  afterAll(() => rm(dir, { recursive: true, force: true }))

  it('serves files and falls back to index.html for client routes', async () => {
    const app = createApp({ auth: fakeAuth, db: fakeDb, staticDir: dir })
    expect(await (await app.request('/app.js')).text()).toBe('console.log(1)')
    const spa = await app.request('/admin')
    expect(spa.status).toBe(200)
    expect(await spa.text()).toContain('spa')
    // API 404s are not swallowed by the SPA fallback
    expect((await app.request('/api/nope')).status).toBe(404)
  })
})
