import { useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { isAdmin } from '@shared/roles'
import { authClient } from '@client/lib/auth-client'
import { useAuthSession } from '@client/lib/session'
import { cn } from '@client/lib/cn'
import { Button } from './ui/Button'

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-theme px-3 py-1.5 text-sm font-medium',
    isActive ? 'bg-surface-muted' : 'hover:bg-surface-muted',
  )

export function Layout() {
  const { data: session } = useAuthSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const signOut = async () => {
    await authClient.signOut()
    queryClient.clear()
    await navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-primary">
            Running Planner
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {session ? (
              <>
                <NavLink to="/app" className={navClass}>
                  My page
                </NavLink>
                <NavLink to="/settings" className={navClass}>
                  Settings
                </NavLink>
                {isAdmin(session.user.role) && (
                  <NavLink to="/admin" className={navClass}>
                    Admin
                  </NavLink>
                )}
                <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                  Sign out
                </Button>
              </>
            ) : (
              <NavLink to="/sign-in" className={navClass}>
                Sign in
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-border py-4 text-center text-sm text-muted">
        Running Planner
      </footer>
    </div>
  )
}
