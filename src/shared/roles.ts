export const ROLES = { admin: 'admin', user: 'user' } as const
export type Role = (typeof ROLES)[keyof typeof ROLES]

/** Better Auth stores roles as a comma separated string. */
export function hasRole(role: string | null | undefined, wanted: Role): boolean {
  if (!role) return false
  return role
    .split(',')
    .map((r) => r.trim())
    .includes(wanted)
}

export const isAdmin = (role: string | null | undefined) => hasRole(role, ROLES.admin)
