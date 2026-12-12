# Running Planner

Project goals and roadmap: **docs/GOALS.md**. Keep it updated when goals, scope or
decisions change (and bump its "Last updated" date).

## Commands

- `npm run dev` — Vite :5173 (proxies /api) + Hono API :3000
- `npm run check` — tsc + eslint + vitest. Run before committing.
- `npm run test:e2e` — Playwright (needs Mailpit on :8025 and TEST_DATABASE_URL)
- `npm run db:generate` after editing `src/server/db/schema.ts`, then `npm run db:migrate`

## Structure

- `src/client` — React SPA. Routes in `routes/routes.tsx`, guards in `routes/guards.tsx`.
  Read the session ONLY via `useAuthSession()` (`lib/session.ts`) so tests can mock it.
- `src/server` — `app.ts` (createApp factory, DI for tests), `auth.ts` (Better Auth),
  `container.ts` (wires real deps from env), `db/schema.ts` (Drizzle; Better Auth tables first).
- `src/shared` — code used by both (roles).

## Conventions

- Auth is passwordless (Better Auth): magic link + 6-digit code in the same email, and
  passkeys. No passwords. Admin checks are enforced server-side (Better Auth admin
  plugin + `requireAdmin` middleware); client guards are UX.
- Styling: only theme token classes (`bg-surface`, `text-fg`, `text-muted`, `bg-primary`...).
  Never hardcode colors; all colors live in `src/client/styles/theme.css`.
- Every feature gets tests: client (Testing Library + MSW), server unit (fakes), server
  integration (`*.int.test.ts`, real test DB), and e2e for user-visible flows.
- Path aliases: `@client/*`, `@server/*`, `@shared/*`.
- Library majors are new (Vite 8, React Router 8, Vitest 5, MSW 3, Hono 5, TS 6):
  check `node_modules` types when an API looks off (e.g. MSW 3 uses `onUnhandledFrame`).
