import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { hasName } from '@shared/profile'
import { isAdmin } from '@shared/roles'
import { FullPageMessage } from '@client/components/FullPageMessage'
import { hasSkippedWelcome } from '@client/lib/profile-api'
import { useAuthSession } from '@client/lib/session'

/** Renders children only for signed-in users; otherwise redirects to /sign-in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useAuthSession()
  const location = useLocation()
  if (isPending) return <FullPageMessage>Loading…</FullPageMessage>
  if (!session) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  }
  return children
}

/**
 * Renders children only for admins. Non-admins are sent to /app.
 * This is a UX guard only — the API enforces admin access server-side.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useAuthSession()
  if (isPending) return <FullPageMessage>Loading…</FullPageMessage>
  if (!session) return <Navigate to="/sign-in" replace />
  if (!isAdmin(session.user.role)) return <Navigate to="/app" replace />
  return children
}

/**
 * Must be inside RequireAuth. Sends users without a name to the one-time
 * welcome step, unless they chose to skip it.
 */
export function RequireName({ children }: { children: ReactNode }) {
  const { data: session } = useAuthSession()
  if (session && !hasName(session.user.name) && !hasSkippedWelcome(session.user.id)) {
    return <Navigate to="/welcome" replace />
  }
  return children
}

/** Sends already signed-in users away from public-only pages like /sign-in. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useAuthSession()
  if (isPending) return <FullPageMessage>Loading…</FullPageMessage>
  if (session) return <Navigate to="/app" replace />
  return children
}
