export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** Small fetch wrapper for the app's own JSON API (/api/*). */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { credentials: 'include', headers: { accept: 'application/json' } })
  if (!res.ok) {
    let message = res.statusText
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // not JSON
    }
    throw new ApiError(res.status, message || `Request failed (${res.status})`)
  }
  return (await res.json()) as T
}

export interface AdminOverview {
  users: number
  admins: number
  banned: number
}

/** Unwraps a Better Auth client `{ data, error }` result, throwing on error. */
export function unwrap<T>(result: { data: T | null; error: { message?: string } | null }): T {
  if (result.error) throw new Error(result.error.message ?? 'Request failed')
  return result.data as T
}
