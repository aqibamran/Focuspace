# Cadence — task-switching focus app

A calm, ADHD-friendly focus timer with two modes:

- **Quick** — pomodoro-style sessions that rotate through several tasks one slot at a time, with optional rests.
- **Day Plan** — schedule whole days as clock-time blocks; each block is either a single-focus countdown or a switch session. Blocks alarm when their time arrives.

Gamification (XP, levels, daily streak, badges, a daily-minutes goal ring) runs across both modes. Light and dark themes follow the system appearance.

This is a complete, runnable **Expo (managed) + TypeScript (strict)** project. All persistent state lives in **expo-sqlite** behind a typed repository layer.

---

## Running

```bash
cd cadence-expo
npm install
npx expo start
```

Then press `i` (iOS simulator), `a` (Android emulator), or scan the QR code with **Expo Go**.

```bash
npm run typecheck   # tsc --noEmit, strict mode
```

> **Notifications in Expo Go:** scheduled local notifications are limited in Expo Go on Android (SDK 53+). The in-app alarm takeover always works; OS-level scheduled alerts light up in a development build. All notification calls are guarded, so their absence never breaks the app.

---

## Architecture

```
app/                         expo-router routes (screens only — compose components)
  _layout.tsx                DB init, fonts, theme, splash, global alarm watcher
  (tabs)/                    floating pill tab bar
    index.tsx                Home (Quick mode + Day Plan entry)
    progress.tsx             XP / level / weekly chart / badges / history
  agenda.tsx                 Day Plan timeline + add/edit + routines sheets
  builder.tsx                Quick session builder
  session/
    active.tsx               switch-session runner
    block.tsx                single-focus block runner
    alarm.tsx                "It's time" full-screen takeover
    complete.tsx             session/block celebration
    day-complete.tsx         whole-day celebration (full-day bonus, Perfect Day)

src/
  theme/                     ONE source of truth for design tokens
    tokens.ts                colors (light+dark), spacing, radii, type, TASK_COLORS
    ThemeContext.tsx         provides the active theme (follows system scheme)
  types/models.ts            TypeScript interfaces for every data model
  logic/                     pure, framework-free business logic (unit-testable)
    time.ts                  date / duration / clock formatting
    gamification.ts          XP curve, levels, badge definitions
    planner.ts               session plan build/advance + deadline-based catch-up
  db/
    database.ts              schema + migrations + seed (the ONLY place with raw DDL)
    repositories/            typed data access — screens never write SQL
      tasksRepo, presetsRepo, statsRepo, dayPlanRepo,
      routinesRepo, sessionRepo, settingsRepo
  services/                  side-effecting integrations
    notifications.ts         expo-notifications (guarded)
    feedback.ts              expo-haptics + chime (expo-av)
  hooks/                     business logic bound to React state
    useSessionEngine.ts      drives switch sessions (tick, pause, skip, background)
    useBlockRunner.ts        drives single-focus block countdowns
    useDayPlan.ts            today's blocks, live status sweep, CRUD, routines
    useStatsData.ts          read-model for Home + Progress
  sessions/                  orchestration that ties hooks → repos → navigation
    SessionController.tsx     start a quick session / start a block
    finishSession.ts          credit stats, update block, check day completion, route
  components/                reusable presentational UI (no business logic)
    Icon, Primitives, Buttons, Controls, Progress, Confetti,
    Sheet, Timeline, Cards, BlockSheetForm
```

### Principles applied

- **Data-access layer.** All SQL lives in `src/db`. Schema + migrations are defined once in `database.ts` (tracked by `PRAGMA user_version`); screens call typed repository functions like `dayPlanRepo.forDate()` or `statsRepo.credit()` and never see SQL.
- **Typed models.** Every entity has an interface in `src/types/models.ts`; repositories map rows ↔ models so the rest of the app is fully typed.
- **Reusable components.** `src/components` holds buttons, cards, inputs, rings, the timeline, and layout primitives. Screens compose them; they don't redefine styles inline.
- **Centralized theme.** Colors, spacing, radii, and typography live in `src/theme/tokens.ts`. Change the palette in one place and the whole app — light and dark — follows.
- **Logic out of components.** Pure logic sits in `src/logic`; stateful logic in `src/hooks` and `src/sessions`. Presentational components stay declarative.
- **Explicit states.** `Screen`s render `LoadingView` while the DB read is in flight, `ErrorView` (with retry) on failure, and dedicated empty states (e.g. "Plan your day").

### Robust timer logic (backgrounding)

Countdowns are **deadline-based**, not interval-counted. A running session stores `slotEndsAt` (epoch ms); the runner persists it to SQLite. On resume (`AppState` → `active`) or on mount, `planner.catchUp()` recomputes the correct slot by replaying any deadlines that passed while the app was backgrounded or killed, firing the appropriate haptic/chime for the most recent transition. Pausing converts the deadline back to `remainingMs`; resuming re-derives a fresh deadline.

### Theme

Warm paper background with a sage primary, honey accent, and slate-blue rest tint; Bricolage Grotesque for display, Instrument Sans for body, Spline Sans Mono for the timer. Dark mode lifts the same hues over near-black surfaces.
