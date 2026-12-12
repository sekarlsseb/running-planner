import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { isValidEmail } from '@shared/profile'
import { NameForm } from '@client/components/NameForm'
import { Button } from '@client/components/ui/Button'
import { Card } from '@client/components/ui/Card'
import { ConfirmDialog } from '@client/components/ui/ConfirmDialog'
import { Input } from '@client/components/ui/Input'
import { passkeysSupported } from '@client/lib/auth-client'
import { guessDeviceName, profileApi, type UserPasskey } from '@client/lib/profile-api'
import { useAuthSession } from '@client/lib/session'

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = `settings-${title.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <Card>
      <section aria-labelledby={id} className="flex flex-col gap-4">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        {children}
      </section>
    </Card>
  )
}

const Notice = ({ children }: { children: ReactNode }) => (
  <p role="status" className="rounded-theme bg-surface-muted p-3 text-sm">
    {children}
  </p>
)

const ErrorText = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="text-sm text-danger">
    {children}
  </p>
)

export function SettingsPage() {
  const { data: session } = useAuthSession()
  if (!session) return null
  const { user } = session

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted">Manage your profile and account.</p>
      </div>
      <ProfileSection name={user.name} />
      <EmailSection email={user.email} />
      <PasskeysSection />
      <DevicesSection />
      <DeleteAccountSection />
    </div>
  )
}

function ProfileSection({ name }: { name: string }) {
  const [saved, setSaved] = useState(false)
  return (
    <Section title="Profile">
      <p className="text-sm text-muted">Your name is shown on your page and in your plans.</p>
      <NameForm initialName={name} submitLabel="Save" onSaved={() => setSaved(true)} />
      {saved && <Notice>Your name has been saved.</Notice>}
    </Section>
  )
}

/** Eye (hidden, click to show) / eye with a slash (shown, click to hide). */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  )
}

function EmailSection({ email }: { email: string }) {
  const [params] = useSearchParams()
  const [newEmail, setNewEmail] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [sentTo, setSentTo] = useState<string>()
  const [showEmail, setShowEmail] = useState(false)

  const change = useMutation({
    mutationFn: profileApi.changeEmail,
    onSuccess: (_data, value) => {
      setSentTo(value)
      setNewEmail('')
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const value = newEmail.trim().toLowerCase()
    if (!isValidEmail(value)) return setFieldError('Enter a valid email address.')
    if (value === email) return setFieldError('That is already your email address.')
    setFieldError(undefined)
    setSentTo(undefined)
    change.mutate(value)
  }

  return (
    <Section title="Email">
      <p className="flex items-center gap-2 text-sm">
        <span>
          Current address:{' '}
          <strong
            aria-hidden={!showEmail}
            className={showEmail ? undefined : 'select-none blur-sm'}
          >
            {email}
          </strong>
        </span>
        <button
          type="button"
          aria-label={showEmail ? 'Hide email address' : 'Show email address'}
          aria-pressed={showEmail}
          onClick={() => setShowEmail((v) => !v)}
          className="rounded-theme p-1 text-muted hover:text-fg"
        >
          <EyeIcon off={showEmail} />
        </button>
      </p>
      {params.get('email') === 'changed' && (
        <Notice>Your email address has been changed. Use it the next time you sign in.</Notice>
      )}
      <form
        aria-label="Change email"
        onSubmit={submit}
        noValidate
        className="flex flex-col gap-3 sm:flex-row sm:items-start"
      >
        <div className="flex-1">
          <Input
            label="New email address"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            error={fieldError}
          />
        </div>
        <Button type="submit" disabled={change.isPending} className="sm:mt-6">
          {change.isPending ? 'Sending…' : 'Change email'}
        </Button>
      </form>
      {sentTo && (
        <Notice>
          To keep your account safe, we sent a confirmation link to <strong>{email}</strong>. After
          you approve it there, we send a verification link to <strong>{sentTo}</strong>. Your
          address changes once both links are clicked.
        </Notice>
      )}
      {change.isError && (
        <ErrorText>{errorMessage(change.error, 'Could not start the email change.')}</ErrorText>
      )}
    </Section>
  )
}

const formatDate = (value: UserPasskey['createdAt']) =>
  value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : undefined

function PasskeysSection() {
  const queryClient = useQueryClient()
  const supported = passkeysSupported()
  const [removing, setRemoving] = useState<UserPasskey>()
  const passkeys = useQuery({
    queryKey: ['profile', 'passkeys'],
    queryFn: profileApi.listPasskeys,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['profile', 'passkeys'] })
  const add = useMutation({
    mutationFn: () => profileApi.addPasskey(guessDeviceName(navigator.userAgent)),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (id: string) => profileApi.deletePasskey(id),
    onSuccess: refresh,
    onSettled: () => setRemoving(undefined),
  })
  const list = passkeys.data ?? []
  const error = add.error ?? remove.error ?? passkeys.error

  return (
    <Section title="Passkeys">
      <p className="text-sm text-muted">
        Sign in with your fingerprint, face or device PIN instead of waiting for an email. Your
        email link and code keep working.
      </p>
      {passkeys.isPending ? (
        <p className="text-sm text-muted">Loading your passkeys…</p>
      ) : list.length === 0 ? (
        <p className="text-sm">You have no passkeys yet.</p>
      ) : (
        <ul aria-label="Your passkeys" className="flex flex-col divide-y divide-border">
          {list.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2">
              <div>
                <p className="font-medium">{p.name || 'Passkey'}</p>
                {formatDate(p.createdAt) && (
                  <p className="text-sm text-muted">Added {formatDate(p.createdAt)}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRemoving(p)}
                aria-label={`Remove ${p.name || 'passkey'}`}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      {supported ? (
        <div>
          <Button variant="secondary" onClick={() => add.mutate()} disabled={add.isPending}>
            {add.isPending ? 'Waiting for your device…' : 'Add a passkey'}
          </Button>
        </div>
      ) : (
        <Notice>This browser does not support passkeys. Use the email link or code instead.</Notice>
      )}
      {add.isSuccess && <Notice>Your passkey has been added.</Notice>}
      {(add.isError || remove.isError || passkeys.isError) && (
        <ErrorText>{errorMessage(error, 'Could not load or update your passkeys.')}</ErrorText>
      )}
      <ConfirmDialog
        open={removing !== undefined}
        title="Remove this passkey?"
        message={`You will no longer be able to sign in with "${removing?.name || 'this passkey'}". You can still sign in with the email link or code.`}
        confirmLabel="Remove passkey"
        destructive
        busy={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onCancel={() => setRemoving(undefined)}
      />
    </Section>
  )
}

function DevicesSection() {
  const queryClient = useQueryClient()
  const sessions = useQuery({ queryKey: ['profile', 'sessions'], queryFn: profileApi.listSessions })
  const revoke = useMutation({
    mutationFn: profileApi.revokeOtherSessions,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile', 'sessions'] }),
  })
  const others = Math.max((sessions.data?.length ?? 1) - 1, 0)

  return (
    <Section title="Devices">
      <p className="text-sm text-muted">
        {sessions.isPending
          ? 'Loading your devices…'
          : others === 0
            ? 'You are only signed in on this device.'
            : `You are also signed in on ${others} other ${others === 1 ? 'device' : 'devices'}.`}
      </p>
      <div>
        <Button
          variant="secondary"
          onClick={() => revoke.mutate()}
          disabled={revoke.isPending || others === 0}
        >
          {revoke.isPending ? 'Signing out…' : 'Sign out other devices'}
        </Button>
      </div>
      {revoke.isSuccess && <Notice>You have been signed out on all other devices.</Notice>}
      {(revoke.isError || sessions.isError) && (
        <ErrorText>
          {errorMessage(revoke.error ?? sessions.error, 'Could not load or update your devices.')}
        </ErrorText>
      )}
    </Section>
  )
}

function DeleteAccountSection() {
  const [confirming, setConfirming] = useState(false)
  const remove = useMutation({
    mutationFn: profileApi.requestAccountDeletion,
    onSettled: () => setConfirming(false),
  })

  return (
    <Section title="Delete account">
      <p className="text-sm text-muted">
        Permanently delete your account and all your data. We email you a link to confirm.
      </p>
      <div>
        <Button variant="danger" onClick={() => setConfirming(true)} disabled={remove.isSuccess}>
          Delete my account
        </Button>
      </div>
      {remove.isSuccess && (
        <Notice>
          Check your email. Open the confirmation link in this browser to delete your account.
        </Notice>
      )}
      {remove.isError && (
        <ErrorText>{errorMessage(remove.error, 'Could not start the account deletion.')}</ErrorText>
      )}
      <ConfirmDialog
        open={confirming}
        title="Delete your account?"
        message="We will email you a link. Your account and all your data are deleted when you open it. This cannot be undone."
        confirmLabel="Send confirmation link"
        destructive
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </Section>
  )
}
