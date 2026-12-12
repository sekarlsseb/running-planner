import type { RouteObject } from 'react-router'
import { Layout } from '@client/components/Layout'
import { AdminPage } from '@client/pages/admin/AdminPage'
import { DashboardPage } from '@client/pages/DashboardPage'
import { LandingPage } from '@client/pages/LandingPage'
import { NotFoundPage } from '@client/pages/NotFoundPage'
import { SettingsPage } from '@client/pages/settings/SettingsPage'
import { SignInPage } from '@client/pages/SignInPage'
import { WelcomePage } from '@client/pages/WelcomePage'
import { RedirectIfAuthenticated, RequireAdmin, RequireAuth, RequireName } from './guards'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <LandingPage /> },
      {
        path: 'sign-in',
        element: (
          <RedirectIfAuthenticated>
            <SignInPage />
          </RedirectIfAuthenticated>
        ),
      },
      {
        path: 'app',
        element: (
          <RequireAuth>
            <RequireName>
              <DashboardPage />
            </RequireName>
          </RequireAuth>
        ),
      },
      {
        path: 'welcome',
        element: (
          <RequireAuth>
            <WelcomePage />
          </RequireAuth>
        ),
      },
      {
        path: 'settings',
        element: (
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>
        ),
      },
      {
        path: 'admin',
        element: (
          <RequireAdmin>
            <AdminPage />
          </RequireAdmin>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
