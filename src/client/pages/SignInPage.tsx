import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '@client/components/ui/Button'
import { Card } from '@client/components/ui/Card'
import { Input } from '@client/components/ui/Input'
import { authClient } from '@client/lib/auth-client'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Messages for the ?error= values Better Auth appends when a link fails. */
export const LINK_ERRORS: Record<string, string> = {
  INVALID_TOKEN: 'That sign-in link is invalid or has already been used. Request a new one.',
  EXPIRED_TOKEN: 'That sign-in link has expired. Request a new one.',
  new_user_signup_disabled: 'There is no account for that email address.',
  ATTEMPTS_EXCEEDED: 'That sign-in link has already been used. Request a new one.',
}

type State = { status: 'idle' } | { status: 'sending' } | { status: 'sent'; email: string }

export function SignInPage() {
  const [params] = useSearchParams()
  const linkError = params.get('error')
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [submitError, setSubmitError] = useState<string>()
  const [state, setState] = useState<State>({ status: 'idle' })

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
      setSubmitError(error.message ?? 'Could not send the sign-in link. Try again.')
      setState({ status: 'idle' })
      return
    }
    setState({ status: 'sent', email: value })
  }

  return (
    <div className="mx-auto max-w-md">
      <Card>
        {state.status === 'sent' ? (
          <div role="status" className="flex flex-col gap-3">
            <h1 className="text-2xl font-bold">Check your inbox</h1>
            <p className="text-muted">
              We sent a sign-in link to <strong className="text-fg">{state.email}</strong>. Click
              the button in the email to sign in. The link expires in 15 minutes.
            </p>
            <Button variant="secondary" onClick={() => setState({ status: 'idle' })}>
              Use a different email
            </Button>
          </div>
        ) : (
          <form onSubmit={(e) => void onSubmit(e)} noValidate className="flex flex-col gap-4">
            <div>
              <h1 className="text-2xl font-bold">Sign in</h1>
              <p className="mt-1 text-sm text-muted">
                No password needed — we'll email you a sign-in link.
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
              autoComplete="email"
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
        )}
      </Card>
    </div>
  )
}
