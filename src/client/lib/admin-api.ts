import { ROLES, type Role } from '@shared/roles'
import { apiGet, type AdminOverview } from './api'
import { authClient } from './auth-client'

export interface AdminUser {
  id: string
  name: string
  email: string
  role?: string | null
  banned?: boolean | null
  createdAt: string | Date
}

/** Unwraps Better Auth's `{ data, error }` result, throwing on error. */
function unwrap<T>(result: { data: T | null; error: { message?: string } | null }): T {
  if (result.error) throw new Error(result.error.message ?? 'Request failed')
  return result.data as T
}

export const adminApi = {
  overview: () => apiGet<AdminOverview>('/api/admin/overview'),

  listUsers: async (): Promise<AdminUser[]> => {
    const data = unwrap(
      await authClient.admin.listUsers({
        query: { limit: 200, sortBy: 'createdAt', sortDirection: 'asc' },
      }),
    )
    return data.users as AdminUser[]
  },

  createUser: async (input: { email: string; name: string; role: Role }) =>
    unwrap(await authClient.admin.createUser(input)),

  removeUser: async (userId: string) => unwrap(await authClient.admin.removeUser({ userId })),

  setRole: async (userId: string, role: Role) =>
    unwrap(await authClient.admin.setRole({ userId, role })),

  ban: async (userId: string) => unwrap(await authClient.admin.banUser({ userId })),

  unban: async (userId: string) => unwrap(await authClient.admin.unbanUser({ userId })),
}

export const roleOptions: Role[] = [ROLES.user, ROLES.admin]
