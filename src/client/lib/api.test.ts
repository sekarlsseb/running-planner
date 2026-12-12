import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@client/test/msw-server'
import { ApiError, apiGet } from './api'

describe('apiGet', () => {
  it('returns parsed JSON on success', async () => {
    server.use(http.get('/api/thing', () => HttpResponse.json({ ok: 1 })))
    await expect(apiGet('/api/thing')).resolves.toEqual({ ok: 1 })
  })

  it('throws ApiError with the server error message', async () => {
    server.use(
      http.get('/api/thing', () => HttpResponse.json({ error: 'Forbidden' }, { status: 403 })),
    )
    const err = await apiGet('/api/thing').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 403, message: 'Forbidden' })
  })

  it('falls back to a generic message for non-JSON errors', async () => {
    server.use(http.get('/api/thing', () => new HttpResponse('boom', { status: 500 })))
    await expect(apiGet('/api/thing')).rejects.toMatchObject({ status: 500 })
  })
})
