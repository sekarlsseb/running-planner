import { useState, type FormEvent } from 'react'
import { ROLES, type Role } from '@shared/roles'
import { Button } from '@client/components/ui/Button'
import { Input } from '@client/components/ui/Input'
import { roleOptions } from '@client/lib/admin-api'

export interface AddUserFormProps {
  onSubmit: (input: { email: string; name: string; role: Role }) => Promise<unknown>
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AddUserForm({ onSubmit }: AddUserFormProps) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>(ROLES.user)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(cleanEmail)) return setError('Enter a valid email address.')
    if (!name.trim()) return setError('Enter a name.')
    setError(undefined)
    setBusy(true)
    try {
      await onSubmit({ email: cleanEmail, name: name.trim(), role })
      setEmail('')
      setName('')
      setRole(ROLES.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the user.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      aria-label="Add user"
      onSubmit={(e) => void submit(e)}
      noValidate
      className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
    >
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="flex flex-col gap-1">
        <label htmlFor="new-user-role" className="text-sm font-medium">
          Role
        </label>
        <select
          id="new-user-role"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className="rounded-theme border border-border bg-surface px-3 py-2"
        >
          {roleOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={busy}>
        {busy ? 'Adding…' : 'Add user'}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger sm:col-span-4">
          {error}
        </p>
      )}
    </form>
  )
}
