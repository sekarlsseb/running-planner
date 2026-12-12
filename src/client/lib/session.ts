import { authClient } from './auth-client'

/**
 * The single entry point for reading the current session in components.
 * Keeping it in one place makes it easy to mock in tests.
 */
export function useAuthSession() {
  return authClient.useSession()
}
