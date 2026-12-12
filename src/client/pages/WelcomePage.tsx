import { Link, Navigate, useNavigate } from 'react-router'
import { hasName } from '@shared/profile'
import { NameForm } from '@client/components/NameForm'
import { Card } from '@client/components/ui/Card'
import { skipWelcome } from '@client/lib/profile-api'
import { useAuthSession } from '@client/lib/session'

/** One-time step after the first sign-in that asks users without a name for one. */
export function WelcomePage() {
  const { data: session, refetch } = useAuthSession()
  const navigate = useNavigate()
  if (!session) return null
  if (hasName(session.user.name)) return <Navigate to="/app" replace />

  return (
    <div className="mx-auto max-w-md">
      <Card className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome to Running Planner!</h1>
          <p className="mt-1 text-muted">What should we call you?</p>
        </div>
        <NameForm
          initialName=""
          submitLabel="Continue"
          onSaved={async () => {
            // Make sure the guard on /app sees the new name before going there.
            await refetch()
            await navigate('/app')
          }}
        />
        <Link
          to="/app"
          onClick={() => skipWelcome(session.user.id)}
          className="self-start text-sm text-muted underline hover:text-fg"
        >
          Skip for now
        </Link>
      </Card>
    </div>
  )
}
