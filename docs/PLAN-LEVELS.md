# Plan levels (Norwegian singles method)

_Source of truth for the weekly templates of the plan generator. Decided 2026-12-13
(revised the same day: new templates, rests not counted)._

Levels are by weekly running time: **4–4.5, 5–5.5, 6, 6.5, 7, 7.5, 8 h/week**
(a range is one level).

Conventions:

- **Running time** = warm-up + reps + cool-down + easy runs. **Interval rests are not
  counted.**
- Each quality session lists its own warm-up (WU) and cool-down (CD) in minutes; they vary
  per level so the weekly totals land on round numbers.
- "ST" = sub-threshold. "MP" = marathon pace. Interval rest is shown after the comma.
- Easy runs and interval blocks are in minutes ("3×10" = 3 repetitions of 10 min).
- Sessions have fixed durations (no ranges).

## Weekly templates

| Day | 4–4.5 h | 5–5.5 h | 6 h | 6.5 h | 7 h | 7.5 h | 8 h |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mon | Rest | 40 easy | 45 easy | 50 easy | 55 easy | 60 easy | 60 easy |
| Tue | WU 10 · 2×10 @ 95% MP, 90–120s · CD 10 | WU 10 · 3×10 ST, 90–120s · CD 10 | WU 10 · 3×10 ST, 90–120s · CD 10 | WU 15 · 3×10 ST, 90–120s · CD 10 | WU 17 · 3×11 ST, 90–120s · CD 10 | WU 19 · 3×12 ST, 90–120s · CD 10 | WU 20 · 4×10 ST, 90–120s · CD 10 |
| Wed | 35 easy | 35 easy | 45 easy | 45 easy | 55 easy | 60 easy | 60 easy |
| Thu | WU 10 · 4×5 ST, 60–90s · CD 10 | WU 10 · 5×5 ST, 60–90s · CD 10 | WU 10 · 5×6 ST, 60–90s · CD 10 | WU 15 · 5×6 ST, 60–90s · CD 10 | WU 15 · 5×6 ST, 60–90s · CD 10 | WU 15 · 5×6 ST, 60–90s · CD 10 | WU 19 · 6×6 ST, 60–90s · CD 10 |
| Fri | 35 easy | 40 easy | 40 easy | 45 easy | 50 easy | 55 easy | 60 easy |
| Sat | WU 10 · 7×3 ST, 60s · CD 9 | WU 16 · 8×3 ST, 60s · CD 10 | WU 18 · 9×3 ST, 60s · CD 10 | WU 20 · 10×3 ST, 60s · CD 10 | WU 20 · 10×3 ST, 60s · CD 10 | WU 20 · 10×3 ST, 60s · CD 10 | WU 20 · 10×3 ST, 60s · CD 10 |
| Sun | 60 easy | 70 easy | 75 easy | 80 easy | 85 easy | 95 easy | 105 easy |
| **Total** | **250 min** | **330 min** | **360 min** | **390 min** | **420 min** | **450 min** | **480 min** |

The 9 min cool-down on the 4–4.5 h Saturday is intentional (Saturday = 40 min).
Steps between levels: 4–4.5 → 5–5.5 is +80 min; every other step is +30 min.

## Time trial

Every fourth week (weeks 4, 8, 12… counted from the plan start), Saturday's threshold
session is replaced by a **5 km time trial** with a **15 min warm-up** and a
**10 min cool-down**. The rest of that week is unchanged.

## Fixed target and upgrading

- The user picks their own level; the weekly target is fixed for that level.
- Only the 4–4.5 h Tuesday session is at 95% of marathon pace; all other quality
  sessions are sub-threshold.
- **Upgrade** (whenever the user feels ready) goes in steps; each step is held for two
  weeks, and the last step lands exactly on the next level's template.
  - **Normal upgrade (+30 min)**: two steps of +15 min. Step 1 adds only easy minutes
    (easy runs and warm-ups); step 2 adds the rest, including extra or longer reps.
    Example 6 h → 6.5 h: step 1 = Mon +5, Fri +5, Sun +5 easy; step 2 = Tue and Thu
    warm-up +5 each, Sat warm-up +2 and a 10th rep (= the 6.5 h template).
  - **4–4.5 h → 5–5.5 h (+80 min)**: four steps of about +20 min, each held two weeks
    (the 5–5.5 h template is reached after six weeks). Easy minutes first (including the
    new Monday run); the last step adds the extra reps and switches Tuesday from 95% MP to
    sub-threshold.
- Upgrade increases are applied only where the next level's template is larger than the
  current one (the sessions that differ).
- **Time trial vs upgrade**: the user chooses between (a) waiting to start the upgrade
  until after the next time trial, (b) starting immediately and resetting the four-week
  cycle (the upgrade's first week becomes week 1), or (c) starting immediately and keeping
  the next planned time trial.
- **Downgrade** is instant (no transition).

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

## Open (decide at implementation)

- "95% of marathon pace": 95% of MP speed (i.e. slightly slower than MP)?
- Plan created mid-week: start next Monday, or the current week?
- Race in a time trial week but not on Saturday: what happens to Saturday?
- Downgrade during an upgrade transition: back to the original level's template?
- Pace model (formula, and which race pace per rep length: 3, 5–6, 10–12 min).
- Taper length (by race distance?) and what happens after a race (recovery week or
  resume the normal plan).
