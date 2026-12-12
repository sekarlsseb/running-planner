export const NAME_MAX_LENGTH = 50

/**
 * Validates a display name. Returns the trimmed name, or an error message.
 * Shared so the client form and the server hook apply the same rules.
 */
export function validateName(
  input: unknown,
): { ok: true; name: string } | { ok: false; error: string } {
  if (typeof input !== 'string') return { ok: false, error: 'Enter a name.' }
  const name = input.trim()
  if (!name) return { ok: false, error: 'Enter a name.' }
  if (name.length > NAME_MAX_LENGTH) {
    return { ok: false, error: `Use at most ${NAME_MAX_LENGTH} characters.` }
  }
  return { ok: true, name }
}

export const hasName = (name: string | null | undefined) => Boolean(name?.trim())

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmail = (email: string) => EMAIL_PATTERN.test(email)
