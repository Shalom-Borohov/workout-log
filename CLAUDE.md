# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

אימונים: a Hebrew (RTL) iPhone PWA for running workout routines live and logging them. No backend. Data lives in IndexedDB on the phone, and the user moves it with a JSON backup file. Live at https://shalom-borohov.github.io/workout-log/.

- `docs/specs/2026-10-26-workout-log-design.md` is the source of truth for behaviour. Read it before changing a flow. Record new product decisions there as numbered items marked "(added YYYY-MM-DD)"; a change to an existing decision rewrites that item in place (same number, updated "why").
- `PRODUCT.md` holds the product context: users, principles and Hebrew terms.
## Commands

```bash
npm run dev                                    # Vite dev server (base path /workout-log/)
npm run build                                  # tsc -b (app, node and test configs) + vite build
npm run build:ios                              # web build with base path / + cap sync into ios/
npm run lint                                   # oxlint
npm test                                       # full Vitest suite
npx vitest run test/ui/live.test.tsx           # a single file
npx vitest run test/ui/live.test.tsx -t "skips" # a single test by name
```

CI on a PR runs lint, test and build, plus dependency review and Trivy. A push to `main` tests, builds and deploys to GitHub Pages. `ios-screenshot.yml`, run by hand from the Actions tab or by PRs that edit it, screenshots the picked branch in Safari on the iOS simulator (spec item 79). `ios-app.yml` compiles the iPhone app on GitHub's Mac, for PRs that touch `ios/` or `src/rest/` and by hand. `package.json` isn't in its paths, since nearly every PR raises the version there, so run it by hand on a PR that updates Capacitor. A run by hand on `main` also signs the build and sends it to TestFlight, with secrets from the `ios-signing` environment. Its log is public, so it prints only filtered error lines.

`overrides` in `package.json` lifts `domutils` to 4 for two Trivy CVEs. It comes in through Ionic React's `@stencil/react-output-target`, whose `html-react-parser` 5 still asks for 3, and none of it is in the app's bundle. Drop the override once `npm ls domutils` shows 4.1 or later without it.

## Architecture

Code is in three layers, and dependencies point downward only:

- `src/domain/`: pure functions and types. No React or Dexie.
  - `types.ts`: the data model.
  - `parseNote.ts`: pasted Apple Notes text → routine.
  - `progress.ts`: workout start/prefill, history, ↑/★ changes.
  - `exerciseTrend.ts`: the exercise page's weight chart and the session that holds the best.
  - `workoutEdits.ts`: set and skip edits on a workout, plus navigation helpers.
  - `pairSet.ts`: one ✓ for a set of a pair, ticking both exercises (spec item 153).
  - `workoutStructure.ts`: adding, inserting, moving, editing and removing exercises in a workout, without touching its routine.
  - `workoutReplace.ts`: "החלפת תרגיל" in a workout, which splits an exercise with ticked sets and marks the ticked part (`replacedBy`, spec item 119), and the same split for a switch between reps and time, undone by switching back while the sheet is open (`editInWorkout`, spec item 133).
  - `routineEdit.ts`: routine editor operations.
  - `routineVersions.ts`: when a changed routine keeps its previous version, and switching between versions (spec item 152).
  - `versionDifference.ts`: which exercises differ between a kept version and the current one.
  - `routineFromWorkout.ts`: an edited workout → routine (for "עדכון"/"שמירה כאימון חדש" at סיום), and `matchesRoutine` for whether to offer it.
  - `flatExercises.ts`: exercises whose best set hasn't moved, for "בלי שינוי" in תרגילים (spec item 126).
  - `timeline.ts`: week grouping.
  - `format.ts`: display formatting.
- `src/data/`:
  - `db.ts`: the Dexie database (`routines`, `workouts`, `dailyLogs`, `exerciseAreas`, `activityDetails`, and `settings` for the background photo, backup status and hidden flat exercises).
  - `hiddenFlat.ts`: exercises hidden from "בלי שינוי", each until its best changes. Kept in `settings`, not in backups.
  - `activityDetails.ts`: notes and locations per activity. No screen uses it since the rollback to the 1.17.0 app (spec item 106); backups and restore still carry the table.
  - `migrate.ts`: `Legacy*` types and `upgrade*` functions, shared by the Dexie upgrade and backup import.
  - `repo.ts`: thin write and query functions.
  - `hooks.ts`: `useLiveQuery` hooks the pages read from.
  - `backup.ts`: backup export/import, with hand-written type guards for the JSON.
  - `rawStoredData.ts`: reads the stored tables with plain IndexedDB, around Dexie, for the export when the database failed to open (spec item 115).
- `src/pages/<feature>/` (`live`, `routines`, `timeline`, `daily`, `exercises`, `settings`): grouped by feature. Each folder holds that screen's components, hooks, CSS and copy, and features don't import from each other.
- Shared UI goes in `src/components/`, `src/hooks/`, `src/navigation/` and `src/copy/`. Move code there only once a second feature needs it.
- `src/recovery/`: an error boundary above `IonApp`, and a plain screen with no Ionic and no router that can still export a backup (spec item 53). The boundary also shows it when the database fails to open, since live queries never report that (spec item 115).
- `src/appUpdate/`: the update bar, the "מה חדש" sheet and `changelog.ts`, rendered by `Tabs.tsx` and Settings.
- `src/rest/`: the rest timer's app-level clock and its sound. `Tabs.tsx` mounts it (`RestClock`), so a rest keeps running and rings on any tab. The running rest is saved in localStorage (`src/data/runningRest.ts`), and the clock re-syncs from it when the app returns from the background. It stops itself when the active workout is finished, deleted or done. `setClock.ts` is the same pattern for a timed set's clock (`SetClock`, spec item 145), saved in `src/data/runningSetClock.ts`. It keeps the rest it replaced (`replacedRest`) and brings it back when it is stopped without a ✓. `SetClockStatus` announces "הגיע הזמן" from `Tabs.tsx`, since a live region has to be on the page before its text changes. `restAlarm.ts` keeps the iPhone app's one alarm matching the rest (spec item 151) and does nothing on the web.
- `ios/`: the iPhone app, a Capacitor shell around the same build (`capacitor.config.json`). `RestAlarmPlugin.swift` is the only native feature. There is no Mac here, so `project.pbxproj` is edited by hand and Swift is first compiled by `ios-app.yml`.
  - Only the app target asks for iOS 26.1. The project-level `IPHONEOS_DEPLOYMENT_TARGET` stays 16.0: Capacitor copies the first one it finds into `CapApp-SPM/Package.swift`, whose tools version has no iOS 26.
- `src/usage/`: usage tracking with PostHog (spec item 130), started from `main.tsx` and off unless the build has `VITE_POSTHOG_TOKEN`. `scrubEvent.ts` removes digits and all but a short list of attributes from every event before it is sent, and `controlNames.ts` names the Ionic controls PostHog can't read. A new place that shows a note or other typed text outside a field needs `NO_CAPTURE_CLASS`.

Updates:

- `vite-plugin-pwa` runs with `registerType: 'prompt'`, so a new service worker waits until the user taps "עדכון" (`UpdateBar`, through `useRegisterSW`).
- `updateChecks.ts` calls `registration.update()` when the app becomes visible and hourly. iOS doesn't check on its own when a Home Screen app resumes.
- The last version whose notes were shown is kept in `localStorage` (`src/data/seenVersion.ts`). `test/setup.ts` marks the running version as seen before each test.

Data model essentials:

- Routine → sections → items → exercises.
  - The set count lives on the section. An item may override it (`RoutineItem.sets`; `null` means use the section's).
  - An item with two exercises is a pair (superset). There is no discriminator field.
  - A target is `{kind:'reps'}` or `{kind:'duration', seconds}`. Weights are kg, `number | null`.
- A workout is a snapshot copied from the routine when it starts (`startWorkout`). It carries its own `SetLog`s, prefilled from the last session of the same exercise.
- Exercises are identified by exact name across routines and workouts. There is no exercise table, and history is derived. The only per-exercise data is the body area, in `exerciseAreas`, keyed by name (`src/data/exerciseAreas.ts`).
- A workout is active while `finishedAt === null`. Only one can be active at a time (`beginWorkout`).

Routing:

- The app uses `IonReactHashRouter` because it is hosted on GitHub Pages.
- The root `IonRouterOutlet` holds `/tabs/*` (`Tabs.tsx`, with its own outlet and tab bar) and a redirect from the old `/workout/:id`.
- The live workout page sits under the tab it was opened from: `/tabs/timeline/workout/:id`, `/tabs/routines/workout/:id` or `/tabs/daily/workout/:id` (`workoutPath(tab, id)`). The tab bar is hidden on it.
  - Ionic React assigns a page to a tab only if its URL is under that tab's path. A page outside every tab makes going back count as a tab switch, which has no animation.
  - Keep it there. Ionic unmounts a nested outlet's pages while you're in a sibling root route, so a swipe-back would reveal a blank shell.
- The same live page edits a finished workout (edit mode, entered via the detail page's "עריכה").
- Swipe-back is Ionic's own gesture (right edge in RTL). `src/navigation/edgeSwipe.ts` blocks iOS's built-in edge swipe by calling `preventDefault()` on `touchstart` within 20 px of either edge, unless the touch starts on a control. A scroll that starts in that strip therefore does not scroll.
  - In a Home Screen app on a Hebrew iPhone, iOS's swipe also uses the right edge. When both ran, the app jumped and froze taps (ionic-framework#29733, #22299). With only iOS's swipe, it slid a snapshot and then flashed the old page.
- `src/navigation/tapGuard.ts` ignores taps while an Ionic page transition is still animating, for at most 1 s per transition, so a stuck animation can't freeze the app. It also ignores taps for 300 ms after a live workout auto-advances (spec item 58).
  - Without it, a tap during the end of a swipe-back reuses a page that Ionic then hides with `display: none`.

Live page state:

- `LiveWorkout` keeps the workout in local state plus a ref.
- Every edit runs a pure `workoutEdits` function, then `saveWorkout` fire-and-forget. The UI never waits on IndexedDB.

Schema changes:

- The data lives only on the phone, so schema changes must be additive.
- Add a new `this.version(n)` in `db.ts`, with an `.upgrade()` callback that fills defaults through `migrate.ts`.
- The upgrade leaves a record that fails the guards in `backup.ts` as stored and upgrades the rest (spec item 115). Test it with a seeded bad record.
- Make the guards in `backup.ts` accept the legacy shape, so old backup files still import. If the backup version goes up, label `exportRawBackup`'s file with the version that matches the stored shape (spec item 115).
- Upgrade the restore undo copy too (the `restoreCopy` row in `settings`, `src/data/restore.ts`). It holds whole tables, and an undo writes them back as they are.
- Cover both with a test that opens a database in the previous version (see `test/unit/migrate.test.ts`).

## Testing

- Vitest with jsdom and fake-indexeddb (`test/setup.ts`). Tests live only under `test/`:
  - `test/unit/`: domain and repo tests.
  - `test/ui/`: full-app tests.
- `test/setup.ts` sets `dir="rtl"` on the page, as `index.html` does, so tests see what the phone sees. Ionic's `IonItemSliding.open()` was a silent no-op in RTL (issue #77) and the suite, then LTR, never caught it.
- `test/setup.ts` waits for a sheet that is still opening before it unmounts the page. Otherwise Ionic finishes opening it in the next test and hides that test's page from role queries (issue #188). A sheet counts as opening from Ionic's `ionMount` until its `ionModalDidPresent`, even if the page has already removed it: Ionic puts a removed sheet back in the page after closing it, so its place in the DOM says nothing (issue #192). A sheet the page has set to open also counts until its `ionMount`, on the first opening and after the page itself has closed it. Otherwise `isOpen` says nothing either, since a sheet Ionic closed because its page was removed keeps it.
- `sequence.hooks: 'list'` in `vite.config.ts` runs that wait before a test file's own `afterEach`. In Vitest's default order, a file that restores real timers there throws away the frames Ionic still needs, and the wait times out (issue #192). An `afterEach` inside a `describe` still runs before the wait, so restore full fake timers at the top level of the file.
- `findBy…` and `waitFor` give up after 5 s (`test/setup.ts`), not Testing Library's 1 s: the first render in a file takes up to 0.7 s on an idle machine and passed 1 s on a busy one. `testTimeout` in `vite.config.ts` stays well above it, so a failure names the missing element instead of "Test timed out".
- After a test closes a sheet, wait for the sheet's contents to leave the page before the next step. "No open sheet" (`OPEN_MODAL`) is also true while the sheet is still opening.
- UI tests seed the database with `resetDb()` and `saveRoutine`/`saveWorkout`, then `renderAt('/path')`. That renders `AppRoutes` in a memory router, and `currentPath()` reads the location.
- Builders are in `test/helpers/workouts.ts`: `routine`, `routineExercise`, `workout`, `exercise`, `done`, `open`, `reps`, `oct`.
- Ionic inputs and segments need the custom-event helpers in `test/helpers/ionic.ts` (`ionChange`, `ionInput`, `ionField`, `actionSheetPresented`). Plain `fireEvent.change` won't reach them.
- Scope queries to the visible page (`visibleAll`, `ionElement`), because Ionic keeps hidden pages in the DOM.
- `test.fakeTimers.toFake` in `vite.config.ts` leaves out `setImmediate`. fake-indexeddb schedules its work on it, and when it's faked, a transaction with two steps fails with `PrematureCommitError`, which only happens in tests.

## Conventions

- All UI copy is Hebrew and lives in constants, never inline in components. A screen's own text is in its feature folder (`src/pages/<feature>/copy.ts`, one `<FEATURE>_COPY` object). Text used by more than one feature is in `src/copy/` (`COMMON_COPY`, `FORMAT_COPY`, `APP_COPY`). Tests keep Hebrew literals, as an independent check. Use the terms in `PRODUCT.md` (אימון, חלק, סט, חזרות, סיכום, …).
- Name values that encode a decision (limits, defaults, durations, MIME types, keys) as consts in the module that owns them. Discriminated-union tags (`'reps'`, `'duration'`) and framework API values (`'cancel'`, `'root'`) stay inline; the types check them.
- Ionic is forced to iOS mode. Colour tokens are in `src/theme.css`, and light/dark follow the phone.
- Screens are designed and checked at about 390×797 first, the owner's iPhone 17e as a Home Screen app, with the bottom 34 px left to the home bar. Then check at 375×647, so nothing is cut off on a small screen (spec item 105). Don't add `max-height` special cases for short screens.
- No `as` casts (`as const` is fine) and no `?? ''`/`?? 0` fallbacks to satisfy types. Narrow parsed JSON with type guards.
- Durations are stored in seconds. Minutes are a display unit only.
- Every PR with a change the user can notice raises `version` in `package.json`: the minor number for features, the patch number for fixes, and the major number only when the whole app changes how it looks or works (2.0.0 and 3.0.0 were dark redesigns, 4.0.0 went back to the 1.17.0 app, spec item 106). Dependency, CI and docs-only PRs don't (spec item 35). Settings shows it with the build time.
- The same PR adds a release to `src/appUpdate/changelog.ts`: short Hebrew lines for what the user will notice, under `features` and `fixes`. The phone shows them once after updating.
- Keep files under about 250 lines, split by responsibility.
