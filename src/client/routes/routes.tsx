import type { RouteObject } from 'react-router'
import { Layout } from '@client/components/Layout'
import { AdminPage } from '@client/pages/admin/AdminPage'
import { DashboardPage } from '@client/pages/DashboardPage'
import { LandingPage } from '@client/pages/LandingPage'
import { NotFoundPage } from '@client/pages/NotFoundPage'
import { SignInPage } from '@client/pages/SignInPage'
import { RedirectIfAuthenticated, RequireAdmin, RequireAuth } from './guards'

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
            <DashboardPage />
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
