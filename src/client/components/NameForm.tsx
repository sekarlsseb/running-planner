import { useState, type FormEvent } from 'react'
import { NAME_MAX_LENGTH, validateName } from '@shared/profile'
import { profileApi } from '@client/lib/profile-api'
import { Button } from './ui/Button'
import { Input } from './ui/Input'

export interface NameFormProps {
  initialName: string
  submitLabel: string
  /** Called with the saved name after a successful save. */
  onSaved?: (name: string) => void | Promise<void>
}

/** Edits the signed-in user's display name. Used on the welcome step and in settings. */
export function NameForm({ initialName, submitLabel, onSaved }: NameFormProps) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const result = validateName(name)
    if (!result.ok) return setError(result.error)
    setError(undefined)
    setBusy(true)
    try {
      await profileApi.updateName(result.name)
      setName(result.name)
      await onSaved?.(result.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your name.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      aria-label="Your name"
      onSubmit={(e) => void submit(e)}
      noValidate
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
    >
      <div className="flex-1">
        <Input
          label="Name"
          name="name"
          autoComplete="name"
          maxLength={NAME_MAX_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={error}
        />
      </div>
      <Button type="submit" disabled={busy} className="sm:mt-6">
        {busy ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
