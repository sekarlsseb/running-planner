import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ROLES, isAdmin, type Role } from '@shared/roles'
import { Button } from '@client/components/ui/Button'
import { Card } from '@client/components/ui/Card'
import { ConfirmDialog } from '@client/components/ui/ConfirmDialog'
import { adminApi, type AdminUser } from '@client/lib/admin-api'
import { useAuthSession } from '@client/lib/session'
import { AddUserForm } from './AddUserForm'

type PendingAction =
  | { kind: 'remove'; user: AdminUser }
  | { kind: 'ban'; user: AdminUser }
  | { kind: 'role'; user: AdminUser; role: Role }

export function AdminPage() {
  const queryClient = useQueryClient()
  const { data: session } = useAuthSession()
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [actionError, setActionError] = useState<string>()

  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: adminApi.overview })
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: adminApi.listUsers })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })

  const createUser = useMutation({ mutationFn: adminApi.createUser, onSuccess: refresh })

  const runAction = useMutation({
    mutationFn: async (action: PendingAction) => {
      switch (action.kind) {
        case 'remove':
          return adminApi.removeUser(action.user.id)
        case 'ban':
          return adminApi.ban(action.user.id)
        case 'role':
          return adminApi.setRole(action.user.id, action.role)
      }
    },
    onSuccess: async () => {
      setPending(null)
      setActionError(undefined)
      await refresh()
    },
    onError: (err) => {
      setPending(null)
      setActionError(err instanceof Error ? err.message : 'Action failed')
    },
  })

  const unban = useMutation({
    mutationFn: adminApi.unban,
    onSuccess: refresh,
    onError: (err) => setActionError(err.message),
  })

  const dialog = pending && describe(pending)

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Administration</h1>

      <section aria-label="Overview" className="grid gap-4 sm:grid-cols-3">
        <Stat label="Users" value={overview.data?.users} />
        <Stat label="Admins" value={overview.data?.admins} />
        <Stat label="Banned" value={overview.data?.banned} />
      </section>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Add user</h2>
        <AddUserForm onSubmit={(input) => createUser.mutateAsync(input)} />
        <p className="mt-3 text-sm text-muted">
          New users sign in with a magic link sent to their email address.
        </p>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Users</h2>
        {actionError && (
          <p role="alert" className="mb-3 text-sm text-danger">
            {actionError}
          </p>
        )}
        {users.isPending && <p role="status">Loading users…</p>}
        {users.isError && (
          <p role="alert" className="text-danger">
            Could not load users: {users.error.message}
          </p>
        )}
        {users.data && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Role</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.data.map((u) => {
                  const self = u.id === session?.user.id
                  const admin = isAdmin(u.role)
                  return (
                    <tr key={u.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4">{u.name}</td>
                      <td className="py-2 pr-4">{u.email}</td>
                      <td className="py-2 pr-4">{admin ? ROLES.admin : ROLES.user}</td>
                      <td className="py-2 pr-4">
                        {u.banned ? <span className="text-danger">Banned</span> : 'Active'}
                      </td>
                      <td className="py-2">
                        {self ? (
                          <span className="text-muted">You</span>
                        ) : (
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              aria-label={`${admin ? 'Make user' : 'Make admin'}: ${u.email}`}
                              onClick={() =>
                                setPending({
                                  kind: 'role',
                                  user: u,
                                  role: admin ? ROLES.user : ROLES.admin,
                                })
                              }
                            >
                              {admin ? 'Make user' : 'Make admin'}
                            </Button>
                            {u.banned ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                aria-label={`Unban ${u.email}`}
                                onClick={() => unban.mutate(u.id)}
                              >
                                Unban
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                aria-label={`Ban ${u.email}`}
                                onClick={() => setPending({ kind: 'ban', user: u })}
                              >
                                Ban
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="danger"
                              aria-label={`Remove ${u.email}`}
                              onClick={() => setPending({ kind: 'remove', user: u })}
                            >
                              Remove
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pending)}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        confirmLabel={dialog?.confirm}
        destructive={pending?.kind !== 'role'}
        busy={runAction.isPending}
        onConfirm={() => pending && runAction.mutate(pending)}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}

function describe(action: PendingAction) {
  const email = action.user.email
  switch (action.kind) {
    case 'remove':
      return {
        title: 'Remove user?',
        message: `${email} and all their data will be permanently deleted.`,
        confirm: 'Remove',
      }
    case 'ban':
      return {
        title: 'Ban user?',
        message: `${email} will be signed out and can no longer sign in.`,
        confirm: 'Ban',
      }
    case 'role':
      return {
        title: 'Change role?',
        message: `${email} will become ${action.role === ROLES.admin ? 'an admin' : 'a regular user'}.`,
        confirm: 'Change role',
      }
  }
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold" aria-label={`${label}: ${value ?? '…'}`}>
        {value ?? '…'}
      </p>
    </Card>
  )
}
