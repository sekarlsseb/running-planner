import { unwrap } from './api'
import { authClient } from './auth-client'

/** Where emailed links land after an email change or account deletion. */
export const EMAIL_CHANGED_CALLBACK = '/settings?email=changed'
export const ACCOUNT_DELETED_CALLBACK = '/?deleted=1'

/** localStorage key that remembers a user chose "Skip for now" on the welcome step. */
export const welcomeSkippedKey = (userId: string) => `rp:welcome-skipped:${userId}`

export function hasSkippedWelcome(userId: string): boolean {
  try {
    return localStorage.getItem(welcomeSkippedKey(userId)) === '1'
  } catch {
    return false
  }
}

export function skipWelcome(userId: string) {
  try {
    localStorage.setItem(welcomeSkippedKey(userId), '1')
  } catch {
    // Storage unavailable (private mode): the welcome step shows again next time.
  }
}

export interface ActiveSession {
  id: string
  token: string
  userAgent?: string | null
  createdAt: string | Date
}

export interface UserPasskey {
  id: string
  name?: string | null
  createdAt?: string | Date | null
}

/** Friendlier messages for passkey registration errors, by Better Auth error code. */
export const PASSKEY_ADD_ERRORS: Record<string, string> = {
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: 'This device already has a passkey for your account.',
  PREVIOUSLY_REGISTERED: 'This device already has a passkey for your account.',
  REGISTRATION_CANCELLED: 'Adding the passkey was cancelled.',
  ERROR_CEREMONY_ABORTED: 'Adding the passkey was cancelled.',
}

/** A readable default name for a new passkey, e.g. "Chrome on macOS". */
export function guessDeviceName(userAgent: string): string {
  const browser =
    [
      ['Edg/', 'Edge'],
      ['Firefox/', 'Firefox'],
      ['Chrome/', 'Chrome'],
      ['Safari/', 'Safari'],
    ].find(([token]) => userAgent.includes(token!))?.[1] ?? 'Browser'
  const os =
    [
      ['iPhone', 'iPhone'],
      ['iPad', 'iPad'],
      ['Android', 'Android'],
      ['Mac OS X', 'macOS'],
      ['Windows', 'Windows'],
      ['Linux', 'Linux'],
    ].find(([token]) => userAgent.includes(token!))?.[1] ?? 'this device'
  return `${browser} on ${os}`
}

/**
 * Profile actions for the signed-in user. All of them go through Better Auth;
 * updating the name refreshes the session automatically.
 */
export const profileApi = {
  updateName: async (name: string) => unwrap(await authClient.updateUser({ name })),

  /** Emails the CURRENT address to approve the change. */
  changeEmail: async (newEmail: string) =>
    unwrap(await authClient.changeEmail({ newEmail, callbackURL: EMAIL_CHANGED_CALLBACK })),

  listSessions: async (): Promise<ActiveSession[]> =>
    unwrap(await authClient.listSessions()) as ActiveSession[],

  revokeOtherSessions: async () => unwrap(await authClient.revokeOtherSessions()),

  listPasskeys: async (): Promise<UserPasskey[]> =>
    unwrap(await authClient.passkey.listUserPasskeys()) as UserPasskey[],

  /** Runs the browser's passkey dialog and saves the new passkey. */
  addPasskey: async (name: string) => {
    const result = await authClient.passkey.addPasskey({ name })
    const error = result?.error
    const code = error && 'code' in error ? error.code : undefined
    if (code && PASSKEY_ADD_ERRORS[code]) throw new Error(PASSKEY_ADD_ERRORS[code])
    return unwrap(result ?? { data: null, error: null })
  },

  deletePasskey: async (id: string) => unwrap(await authClient.passkey.deletePasskey({ id })),

  /** Emails a confirmation link; the account is deleted when it is followed. */
  requestAccountDeletion: async () =>
    unwrap(await authClient.deleteUser({ callbackURL: ACCOUNT_DELETED_CALLBACK })),
}
