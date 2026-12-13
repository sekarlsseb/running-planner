# Plan levels (Norwegian singles method)

_Source of truth for the weekly templates of the plan generator. Decided 2026-12-13._

Levels are by weekly running time: **4–4.5, 5–5.5, 6, 6.5, 7, 7.5, 8 h/week**
(a range is one level). Every session uses a 10 min warm-up and 10 min cool-down
unless noted. "ST" = sub-threshold. Interval rest is shown after the commas.

## Weekly templates

| Day | 4–4.5 h | 5–5.5 h | 6 h | 6.5 h | 7 h | 7.5 h | 8 h |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mon | Rest | 40 easy | 45 easy | 50 easy | 55 easy | 60 easy | 60 easy |
| Tue | 2×10 @ 95% marathon pace, 90–120s | 3×10 ST, 90–120s | 3×10 ST, 90–120s | 3×10 ST, 90–120s | 3×11 ST, 90–120s | 3×12 ST, 90–120s | 4×10 ST, 90–120s |
| Wed | 35 easy | 35–40 easy | 45 easy | 45 easy | 55 easy | 60 easy | 60 easy |
| Thu | 4×5 ST, 60–90s | 5×5 ST, 60–90s | 5×6 ST, 60–90s | 5×6 ST, 60–90s | 5×6 ST, 60–90s | 5×6 ST, 60–90s | 6×6 ST, 60–90s |
| Fri | 35 easy | 35–40 easy | 40 easy | 40 easy | 50 easy | 55 easy | 60 easy |
| Sat | 7×3 ST, 60s | 8×3 ST, 60s | 9×3 ST, 60s | 10×3 ST, 60s | 10×3 ST, 60s | 10×3 ST, 60s | 10×3 ST, 60s |
| Sun | 60 easy | 70 easy | 75 easy | 80 easy | 85 easy | 95 easy | 105 easy |

Easy runs and interval blocks are in minutes ("3×10" = 3 repetitions of 10 min).

## Time trial

Every fourth week, Saturday's threshold session is replaced by a **5 km time trial**
with a **15 min warm-up** and a **10 min cool-down**.

## Fixed target and upgrading

- The user picks their own level; the weekly target is fixed for that level.
- Only the 4–4.5 h Tuesday session is at 95% of marathon pace; all other quality
  sessions are sub-threshold.
- **Upgrade** (whenever the user feels ready) is a two-step transition: the first half of
  the total weekly increase is added and held fixed for two weeks, then the second half is
  added. E.g. 6 h -> 6.5 h: +15 min for two weeks, then another +15 min (= the 6.5 h plan).
  For the first step the added time is split roughly 1 min threshold per 4 min easy
  (approximate).
- Upgrade increases are applied where the next level's template is larger than the
  current one (the sessions that differ); the second half lands exactly on the next
  level's template.
- **Time trial vs upgrade**: the user chooses between (a) waiting to start the upgrade
  until after the next time trial, (b) starting immediately and resetting the four-week
  cycle, or (c) starting immediately and keeping the next planned time trial.
- **Downgrade** is instant (no transition).
- Time trial weeks: Saturday is only warm-up + 5 km + cool-down; the rest of the week is unchanged.

## Pace settings (user profile inputs, to be designed)

Paces are derived from user settings: latest race time + race distance, and optionally
max heart rate and LTHR. The race time is only used to set paces (not to suggest a
level). If the user improves their time (e.g. a time trial), they update the setting and
paces are recalculated automatically.

## Calendar and plan lifecycle

- A plan always starts on a Monday and has no end: it continues until the user upgrades
  or downgrades.
- A **calendar page** presents the plan.
- On the calendar the user can add a **race** with a distance, and choose whether to
  include a **taper** for it.
- A race in a time trial week counts as that week's time trial. A race on any day
  replaces the session planned for that day.
- The 5 km time trial is run at max effort; its result can be used to update paces.
- The calendar is **view-only for now**. Later: mark sessions as done and log data per
  session (e.g. max heart rate).
- Open (decide at implementation): taper length (by race distance?) and what happens
  after a race (recovery week or resume normal plan).
