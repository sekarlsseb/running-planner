import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { useAuthSession } from '@client/lib/session'
import { routes } from '@client/routes/routes'
import { sessionFor, type adminUser } from './fixtures'

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

type SessionState = ReturnType<typeof useAuthSession>

/**
 * Sets what useAuthSession returns. Requires the test file to call
 * vi.mock('@client/lib/session').
 */
export function mockSession(user: typeof adminUser | null, isPending = false) {
  vi.mocked(useAuthSession).mockReturnValue({
    data: user ? sessionFor(user) : null,
    isPending,
    isRefetching: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as SessionState)
}

/** Renders the full app route tree at the given path. */
export function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = createTestQueryClient()
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { ...utils, router, queryClient, user: userEvent.setup() }
}

/** Renders a single component inside providers. */
export function renderWithProviders(ui: ReactElement, path = '/') {
  const queryClient = createTestQueryClient()
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
  return { ...utils, queryClient, user: userEvent.setup() }
}
