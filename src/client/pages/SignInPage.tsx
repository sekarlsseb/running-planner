import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '@client/components/ui/Button'
import { Card } from '@client/components/ui/Card'
import { Input } from '@client/components/ui/Input'
import {
  authClient,
  passkeyAuth,
  passkeyAutofillAvailable,
  passkeysSupported,
} from '@client/lib/auth-client'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Messages for the ?error= values Better Auth appends when a link fails. */
export const LINK_ERRORS: Record<string, string> = {
  INVALID_TOKEN: 'That sign-in link is invalid or has already been used. Request a new one.',
  EXPIRED_TOKEN: 'That sign-in link has expired. Request a new one.',
  new_user_signup_disabled: 'There is no account for that email address.',
  ATTEMPTS_EXCEEDED: 'That sign-in link has already been used. Request a new one.',
}

/** Messages for errors when signing in with the 6-digit code. */
export const CODE_ERRORS: Record<string, string> = {
  INVALID_OTP: 'That code is not right. Check the email and try again.',
  OTP_EXPIRED: 'That code has expired. Request a new email.',
  TOO_MANY_ATTEMPTS: 'Too many wrong tries. Request a new email to get a new code.',
}

const PASSKEY_ERROR = 'Could not sign in with a passkey. Try again, or use the email link instead.'

type State = { status: 'idle' } | { status: 'sending' } | { status: 'sent'; email: string }

/**
 * Signing in creates a session; RedirectIfAuthenticated (around this page)
 * then sends the user on to /app.
 */
export function SignInPage() {
  const [params] = useSearchParams()
  const linkError = params.get('error')
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [submitError, setSubmitError] = useState<string>()
  const [passkeyError, setPasskeyError] = useState<string>()
  const [passkeyBusy, setPasskeyBusy] = useState(false)
  const [state, setState] = useState<State>({ status: 'idle' })

  // Offer saved passkeys in the email field's autofill, where the browser supports it.
  useEffect(() => {
    let active = true
    void passkeyAutofillAvailable().then((available) => {
      // Errors (e.g. the ceremony was replaced by the button below) are ignored here.
      if (active && available) void passkeyAuth.signIn({ autoFill: true })
    })
    return () => {
      active = false
    }
  }, [])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const value = email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(value)) {
      setFieldError('Enter a valid email address.')
      return
    }
    setFieldError(undefined)
    setSubmitError(undefined)
    setState({ status: 'sending' })
    const { error } = await authClient.signIn.magicLink({
      email: value,
      callbackURL: '/app',
      newUserCallbackURL: '/app',
      errorCallbackURL: '/sign-in',
    })
    if (error) {
      setSubmitError(error.message ?? 'Could not send the sign-in email. Try again.')
      setState({ status: 'idle' })
      return
    }
    setState({ status: 'sent', email: value })
  }

  const signInWithPasskey = async () => {
    setPasskeyError(undefined)
    setPasskeyBusy(true)
    const { error } = await passkeyAuth.signIn()
    setPasskeyBusy(false)
    if (error) setPasskeyError(PASSKEY_ERROR)
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        {state.status === 'sent' ? (
          <div className="flex flex-col gap-4">
            <div role="status" className="flex flex-col gap-3">
              <h1 className="text-2xl font-bold">Check your inbox</h1>
              <p className="text-muted">
                We sent a sign-in link and a 6-digit code to{' '}
                <strong className="text-fg">{state.email}</strong>. Click the button in the email,
                or enter the code below. Both expire in 15 minutes.
              </p>
            </div>
            <CodeForm email={state.email} />
            <Button variant="secondary" onClick={() => setState({ status: 'idle' })}>
              Use a different email
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <form onSubmit={(e) => void onSubmit(e)} noValidate className="flex flex-col gap-4">
              <div>
                <h1 className="text-2xl font-bold">Sign in</h1>
                <p className="mt-1 text-sm text-muted">
                  No password needed. We'll email you a sign-in link and code.
                </p>
              </div>
              {linkError && (
                <p role="alert" className="rounded-theme bg-surface-muted p-3 text-sm text-danger">
                  {LINK_ERRORS[linkError] ?? 'Sign-in failed. Request a new link.'}
                </p>
              )}
              <Input
                label="Email"
                type="email"
                name="email"
                autoComplete="email webauthn"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldError}
              />
              {submitError && (
                <p role="alert" className="text-sm text-danger">
                  {submitError}
                </p>
              )}
              <Button type="submit" disabled={state.status === 'sending'}>
                {state.status === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
              </Button>
            </form>
            {passkeysSupported() && (
              <>
                <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
                  <span className="h-px flex-1 bg-border" />
                  or
                  <span className="h-px flex-1 bg-border" />
                </div>
                <Button
                  variant="secondary"
                  onClick={() => void signInWithPasskey()}
                  disabled={passkeyBusy}
                >
                  {passkeyBusy ? 'Waiting for your passkey…' : 'Sign in with a passkey'}
                </Button>
                {passkeyError && (
                  <p role="alert" className="text-sm text-danger">
                    {passkeyError}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

function CodeForm({ email }: { email: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const otp = code.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit code from the email.')
      return
    }
    setError(undefined)
    setBusy(true)
    const { error: signInError } = await authClient.signIn.emailOtp({ email, otp })
    setBusy(false)
    if (signInError) {
      setError(
        (signInError.code && CODE_ERRORS[signInError.code]) ??
          signInError.message ??
          'Could not sign in with that code.',
      )
    }
  }

  return (
    <form
      aria-label="Sign in with code"
      onSubmit={(e) => void submit(e)}
      noValidate
      className="flex flex-col gap-3"
    >
      <Input
        label="6-digit code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="123 456"
        maxLength={7}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        error={error}
      />
      <Button type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in with code'}
      </Button>
    </form>
  )
}
