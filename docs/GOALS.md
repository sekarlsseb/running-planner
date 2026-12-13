# Running Planner — Project Goals

_Living document. Update it whenever goals, scope or decisions change._
_Last updated: 2026-12-13_

## Vision

A web application where runners create personalised training plans and plan their
fuelling for long runs.

## Core features (long term)

1. **Running plan generator**
   - First (and for now only) method: **Norwegian singles method** (sub-threshold
     intervals, mostly easy volume, one interval session per day).
   - Later: more methods the user selects before generating a plan
     (method selection must be designed as a pluggable strategy).
   - **Seven levels, by weekly running time** (replaces Beginner/Intermediate/Advanced/Elite,
     decided 2026-12-13): 4–4.5, 5–5.5, 6, 6.5, 7, 7.5 and 8 hours per week (a range is
     one level). Full weekly templates: **docs/PLAN-LEVELS.md**. Running time counts
     warm-up, reps, cool-down and easy runs, not interval rests (totals 250–480 min).
   - Weekly target is fixed per level; every fourth week (weeks 4, 8, 12…) Saturday is a
     5 km time trial (15 min warm-up, 10 min cool-down).
   - Users pick their own level. They can upgrade to the next level when they feel ready,
     in steps held two weeks each: normally +15 min (easy minutes first), then +15 min
     (rest, incl. extra reps) onto the next template; 4–4.5 → 5–5.5 h (+80 min) uses four
     ≈20 min steps. Downgrading is instant.
   - Plans start on a Monday and run open-ended (until upgrade/downgrade). A **calendar
     page** shows the plan; users can add a race (with distance) and opt into a taper.
   - Calendar is view-only at first; later: mark sessions done and log data (e.g. max HR).
   - Paces are calculated from user settings: latest race time + distance, and optionally
     max heart rate and LTHR (settings to be added).
2. **Long-run nutrition calculator** — amount of sugar/carbohydrate and salt (sodium)
   needed for a given long run.
3. **Accounts** — passwordless sign-in; no passwords by design (decided 2026-12-12).
   - **Email**: one sign-in email with a magic link and a 6-digit code (the code works
     on another device). Both expire after 15 minutes; the code allows 3 attempts.
   - **Passkeys**: added from `/settings` after the first sign-in, then one-tap sign-in
     (also offered in the email field's autofill). The email stays the recovery path.
   - **Profile settings** (`/settings`): change name; change email (approve from the old
     address, then verify the new one); add/remove passkeys; sign out other devices; delete account (confirmed
     by an emailed link; the last admin cannot delete their account).
   - Users without a name (self-signups) get a one-time welcome step after their first
     sign-in that asks for one ("Skip for now" is remembered per browser), then a banner on
     their page until a name is set.
4. **Administration** — admin-only page to add/remove users, change roles, ban/unban.

## Non-functional goals

- Tests for everything: unit, component (mocked API), integration (real test DB), e2e.
- Theme is swappable: all colors live in `src/client/styles/theme.css`
  (the user may supply a palette later, or keep the current default look).
- Dev: Postgres in a local docker container (port 5432), Mailpit for email.
- Prod: app in a docker container on the same docker network as Postgres.
- Least privilege DB access: app connects as `running-planner`, which owns its databases.

## Tech decisions

| Area     | Choice                                                                              |
| -------- | ----------------------------------------------------------------------------------- |
| Frontend | React 19 + Vite, React Router, TanStack Query, Tailwind v4 with CSS-variable tokens |
| Backend  | Hono on Node, TypeScript                                                            |
| Auth     | Better Auth — magic-link + email-OTP + passkey plugins (no passwords), admin plugin |
| DB       | Postgres, Drizzle ORM + drizzle-kit migrations                                      |
| Email    | Nodemailer over SMTP (Mailpit in dev)                                               |
| Tests    | Vitest, React Testing Library, MSW, Playwright                                      |

## Phases

- [x] **Phase 0** — Planning and goals.
- [x] **Phase 1** — Landing page, magic-link auth, simple user main page, admin page,
      seeded admin + user, tests, Docker setup. _(done, pushed to main 2026-12-12)_
- [x] **Phase 1.5** — Profile settings page + welcome step for users without a name.
      _(done 2026-12-12)_
- [x] **Phase 1.6** — Passkeys + 6-digit code in the sign-in email (still no passwords).
      _(done 2026-12-12)_
- [ ] **Phase 2** — Norwegian singles plan generator (7 weekly-hours levels).
- [ ] **Phase 3** — Long-run nutrition calculator (sugar + salt).
- [ ] **Phase 4** — Multiple selectable training methods.
- [ ] Optional: apply the user's color palette (they like the current look and may keep it).

## Open questions

- Production SMTP provider.
- Inputs for the nutrition calculator (duration, body weight, sweat rate, temperature?).
