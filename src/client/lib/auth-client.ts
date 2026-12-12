import { passkeyClient } from '@better-auth/passkey/client'
import { adminClient, emailOTPClient, magicLinkClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

export const authClient = createAuthClient({
  baseURL: typeof window === 'undefined' ? 'http://localhost:5173' : window.location.origin,
  basePath: '/api/auth',
  plugins: [magicLinkClient(), emailOTPClient(), passkeyClient(), adminClient()],
  // Resolve fetch at call time (lets test mocks such as MSW intercept requests).
  fetchOptions: { customFetchImpl: (input, init) => fetch(input, init) },
})

export type SessionData = typeof authClient.$Infer.Session
export type SessionUser = SessionData['user']

/** True when this browser can create and use passkeys (WebAuthn). */
export const passkeysSupported = () =>
  typeof window !== 'undefined' && typeof window.PublicKeyCredential === 'function'

/** True when the browser can offer saved passkeys in the email field's autofill. */
export async function passkeyAutofillAvailable(): Promise<boolean> {
  if (!passkeysSupported()) return false
  try {
    return (await PublicKeyCredential.isConditionalMediationAvailable?.()) ?? false
  } catch {
    return false
  }
}

/**
 * Passkey sign-in, wrapped in a plain object so tests can stub it
 * (the auth client itself is a proxy and cannot be spied on).
 */
export const passkeyAuth = {
  signIn: (opts?: { autoFill?: boolean }) => authClient.signIn.passkey(opts),
}
