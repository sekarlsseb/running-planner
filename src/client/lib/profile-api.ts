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

  /** Emails a confirmation link; the account is deleted when it is followed. */
  requestAccountDeletion: async () =>
    unwrap(await authClient.deleteUser({ callbackURL: ACCOUNT_DELETED_CALLBACK })),
}
