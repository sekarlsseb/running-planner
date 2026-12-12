import type { AdminUser } from '@client/lib/admin-api'

export const adminUser = {
  id: 'u-admin',
  name: 'Admin',
  email: 'admin@example.com',
  emailVerified: true,
  role: 'admin',
  banned: false,
  image: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
}

export const normalUser = {
  ...adminUser,
  id: 'u-runner',
  name: 'Runner',
  email: 'runner@example.com',
  role: 'user',
}

/** A self-signup who has not set a name yet. */
export const unnamedUser = {
  ...adminUser,
  id: 'u-new',
  name: '',
  email: 'new@example.com',
  role: 'user',
}

export function sessionFor(user: typeof adminUser) {
  return {
    user,
    session: {
      id: `s-${user.id}`,
      userId: user.id,
      token: 'token',
      expiresAt: new Date('2099-01-01'),
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
      ipAddress: null,
      userAgent: null,
    },
  }
}

export const userList = (): AdminUser[] => [
  {
    id: adminUser.id,
    name: 'Admin',
    email: adminUser.email,
    role: 'admin',
    banned: false,
    createdAt: '2026-01-01',
  },
  {
    id: normalUser.id,
    name: 'Runner',
    email: normalUser.email,
    role: 'user',
    banned: false,
    createdAt: '2026-01-02',
  },
  {
    id: 'u-banned',
    name: 'Banned',
    email: 'banned@example.com',
    role: 'user',
    banned: true,
    createdAt: '2026-01-03',
  },
]
