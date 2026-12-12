import { adminClient, magicLinkClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

export const authClient = createAuthClient({
  baseURL: typeof window === 'undefined' ? 'http://localhost:5173' : window.location.origin,
  basePath: '/api/auth',
  plugins: [magicLinkClient(), adminClient()],
  // Resolve fetch at call time (lets test mocks such as MSW intercept requests).
  fetchOptions: { customFetchImpl: (input, init) => fetch(input, init) },
})

export type SessionData = typeof authClient.$Infer.Session
export type SessionUser = SessionData['user']
