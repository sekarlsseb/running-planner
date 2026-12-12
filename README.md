# Running Planner

Create running plans (Norwegian singles method first, four levels from beginner to
elite) and calculate sugar and salt for long runs. See [docs/GOALS.md](docs/GOALS.md)
for the project goals and roadmap.

**Stack:** React 19 + Vite · Hono (Node) · Better Auth (magic link) · Postgres + Drizzle ·
Tailwind v4 · Vitest, Testing Library, MSW, Playwright

## Development setup

1. **Database** (once). The app connects as `running-planner`, which only needs LOGIN.
   It owns its databases, so it can run migrations:
   ```bash
   docker exec -i postgres psql -U postgres < scripts/db/init.sql
   ```
2. **Environment**: `cp .env.example .env` and set the `running-planner` password in
   `DATABASE_URL` and `TEST_DATABASE_URL`, plus a `BETTER_AUTH_SECRET`
   (`openssl rand -base64 32`).
3. **Mail catcher** (Mailpit; inbox at http://localhost:8025):
   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```
4. **Install, migrate, seed, run**:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
   Open http://localhost:5173.

### Signing in

There are no passwords. Enter your email, then click the button in the email
(in development it lands in Mailpit). The seed creates:

| Account | Email (from `.env`)                                        | Role  |
| ------- | ---------------------------------------------------------- | ----- |
| Admin   | `SEED_ADMIN_EMAIL` (default `admin@running-planner.local`) | admin |
| User    | `SEED_USER_EMAIL` (default `user@running-planner.local`)   | user  |

Set `ALLOW_SIGNUP=false` to stop unknown emails from creating accounts.

## Scripts

| Command                          | What it does                                                |
| -------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                    | Vite (5173) + API (3000) with reload                        |
| `npm run check`                  | Typecheck + lint + unit/integration tests                   |
| `npm test`                       | Vitest (client + server projects)                           |
| `npm run test:coverage`          | Tests with coverage report                                  |
| `npm run test:e2e`               | Playwright end-to-end (needs Mailpit + test DB)             |
| `npm run db:generate`            | Create a migration after changing `src/server/db/schema.ts` |
| `npm run db:migrate` / `db:seed` | Apply migrations / create seed users                        |
| `npm run build` / `start`        | Production build / run it                                   |

First run of e2e tests: `npx playwright install chromium`.

## Tests

- **Client** (`src/client/**/*.test.tsx`, jsdom): components and pages with Testing
  Library; HTTP is mocked with MSW (`src/client/test/handlers.ts`); session state is
  mocked via `vi.mock('@client/lib/session')`.
- **Server** (`src/server/**/*.test.ts`): unit tests with fakes, and `*.int.test.ts`
  integration tests against `TEST_DATABASE_URL` (the full magic-link flow, admin
  permissions, seeding). They are skipped if the test database is unreachable.
- **E2E** (`e2e/`): the real app on ports 5174/3100 against the test database, reading
  magic links from Mailpit.

## Theme

All colors, the radius and the font live in
[`src/client/styles/theme.css`](src/client/styles/theme.css) as CSS variables (light and
dark). Components only use token utilities (`bg-surface`, `text-primary`, `text-muted`,
...), so changing the palette means editing that one file.

## Production (Docker)

```bash
cp .env.production.example .env.production   # fill in secrets
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml exec app node dist/server/seed.js
```

The app and Postgres share a private network. On start, the app container applies
migrations and serves both the API and the built client on port 3000.
