# AGENTS.md — Calm Pomodoro Timer

## 1. Purpose

This file is the implementation contract for AI coding assistants working on this project.

Build a lightweight, polished Pomodoro timer mobile app with **Expo + React Native + TypeScript**. The product has three screens:

1. **Pomodoro Timer**
2. **Settings**
3. **Statistics**

The application should feel calm, minimalist, student-friendly, and visually close to the supplied reference UI.

Before making any UI decision, read:

- `design/DESIGN.md`
- `design/Calm Pomodoro Timer App Mockup.png`

Treat `design/DESIGN.md` as the product design source of truth. Treat the reference image as visual direction, not as an asset to display directly in the app.

---

## 2. Product Constraints

### Required stack

- Expo
- React Native
- TypeScript with strict type checking
- Expo Router for navigation
- React Native SVG for the circular timer/progress visualization
- Expo SQLite for local app persistence; AsyncStorage is read only during migration from older installs
- Expo Notifications for timer-completion notifications
- Expo Keep Awake for the optional keep-awake behavior
- Expo Haptics for optional tactile feedback
- Google AdMob through `react-native-google-mobile-ads` for a single interstitial placement when returning from Statistics to Timer
- A small local Android Expo module for actionable timer notifications and device-selected notification sounds

### Product scope

Keep v1 intentionally small.

Required:

- Focus timer
- Short break timer
- Long break timer
- Round tracking
- Pause/resume
- Reset
- Automatic phase transitions based on user settings
- Local settings persistence
- Local daily completed-focus count
- Local completed-focus history and a calm Statistics screen
- Current-month contribution graph based on daily recorded completed focus time with fixed color-intensity bands
- Daily completed-focus count above the Timer ring and in Statistics, with an optional daily-goal badge
- Explicit round-count reset from Settings
- End-of-session notification behavior
- Separate background notification sound, foreground alarm, vibration, and silent preferences
- Android ongoing timer notification with Pause, Resume, and Cancel actions
- Keep-awake preference
- Theme preference
- Google AdMob interstitial monetization on the Statistics → Timer return transition
- Responsive phone layout
- Accessibility basics

Not required for v1:

- Accounts or authentication
- Cloud sync
- Firebase
- Social features
- Leaderboards
- Cross-device syncing
- Tasks/to-do lists
- Calendar integration
- Subscription system
- Complex onboarding
- Server-side APIs

Do not introduce a backend unless the project owner explicitly expands scope.

---

## 3. Core UX

### Timer screen

The default screen should closely match the reference:

- Top-left app identity using a small leaf icon, `Pomodoro`, and a short calming subtitle.
- Top-right Stats and Settings icons, with Stats immediately left of Settings. Both have 44x44 touch targets.
- Large centered circular countdown visualization.
- Horizontal swipes starting within the ring manually select Focus Session, Short Break, or Long Break, wrapping in that order on left swipes and reversing on right swipes. Selection stops an unfinished countdown and loads the chosen phase idle at its full configured duration, preserving rounds and completed history. Vertical gestures continue to scroll. Expose equivalent screen-reader actions and web arrow keys.
- Small uppercase phase label above the time.
- Large `MM:SS` timer value.
- Small botanical/leaf icon inside the timer ring.
- Always show today's completed focus count above the ring as `N sessions today` (`1 session today` for a single completion), even when the goal badge is hidden.
- If enabled and the daily goal is met, show a quiet `Today’s Goal` badge beside the count, separated by a thin vertical divider. Use the supplied green-circle/black-check asset.
- Large green primary action button.
- Small circular reset button beside the primary action.
- Status card showing the current round and next phase.

Default values:

- Focus: 25 minutes
- Short break: 5 minutes
- Long break: 15 minutes
- Rounds before long break: 4
- Daily goal: 8 focus sessions

### Settings screen

Use grouped, rounded cards with section labels and thin separators.

Sections:

1. Timer Durations
2. Behavior
3. Notifications
4. Goals
5. Appearance

Required settings:

- Focus duration
- Short break
- Long break
- Rounds before long break
- Reset round count (with confirmation)
- Auto-start breaks
- Auto-start Pomodoros
- Keep phone awake
- Notification sound
- Foreground alarm
- Vibration
- Silent
- Daily goal
- Show goal badge
- Theme

On Android 8.0+, the Notification sound row opens the system notification-tone picker directly so users can choose a device tone. On other platforms or when the picker cannot open, show a simple Default/None choice. The foreground alarm switch is disabled when Silent or None is selected; Vibration is disabled while Silent is on.
When notification permission is denied, show an `Enable notifications` row at the top of Notifications. It opens this app's system notification controls and disappears when permission is allowed. Refresh permission on return so a running timer can restore its native completion scheduling.

The Settings screen must remain functional on smaller phones by scrolling vertically.

The Timer header Stats icon opens `/statistics`. Statistics shows today's goal progress and completed focus time, seven local-calendar days of completed sessions, a weekly summary, a `This Month` contribution graph, and all-time totals. It offers confirmed history clearing. A completed focus session counts once; paused, reset, and break sessions do not count. Existing counts migrated from AsyncStorage have no known duration, so they contribute to session counts only.

Place `This Month` after the weekly summary and before All Time. Show the current local-calendar month in a Monday-first grid with one numbered box per day, including zero-time and upcoming days. Base intensity on the sum of recorded durations of completed focus sessions for that local day. Use fixed time bands: 0 is neutral, more than 0 and less than 1 hour is lightest green, 1 to less than 2 hours is light green, 2 to less than 3 hours is medium green, and 3 hours or more is strongest green; keep upcoming days muted. Compare the exact captured seconds at hour boundaries. A duration keeps the same intensity across months, regardless of other days' totals, session counts, configured focus duration, or the daily-goal setting. Include the month/year, monthly completed focus time, session and active-day totals, a compact Less/More legend with five color swatches, and selection details with the day's date, focus time, and session count. The legend's screen-reader label exposes all five time bands. Give every day a screen-reader label and a minimum 44 dp touch target, allowing horizontal scrolling on narrow phones or with larger text. Use the semantic colors and metrics defined in `design/DESIGN.md`, including Light, Dark, and System theme support.

Use compact 36 dp visual day boxes (`metrics.statisticsContributionDaySize`) centered inside separate minimum 44 dp touch targets. Center the grid at its intrinsic width within the card and scale boxes/targets with accessibility text size.

The monthly period summary and selected-day summary must match Last 7 Days precisely. Reuse `StatisticsDaySummary` and `StatisticsPeriodSummary` from `StatisticsSummary.tsx` in both sections. Show the selected day as a centered caption in `date · N sessions · focus time` order, using the same localized long-weekday/short-month date format and spacing as the weekly selection. Below it, use the same divider and three equal columns with values above `Sessions`, `Focus time`, and `Active days`. Monthly active days use `N of D`, where D is the full number of days in the current month. Keep monthly totals below the graph/legend and selected day, with no duplicate aggregate summary above the grid. All selected dates, including upcoming days, expose the date, session count, and recorded time.

Load the month from the same SQLite session and legacy-count records as the weekly chart. Refresh it with the existing Statistics lifecycle after completion, foreground return, local-day/month changes, and history clearing. Handle variable month lengths and leap years using local calendar dates. Monthly session/active-day counts include migrated count-only data, but legacy records with no saved duration contribute no focus time or color intensity. Sum only captured completed-focus durations; do not estimate time from counts or the current focus-duration setting. Paused, reset, unfinished, and break sessions add no completed focus time. Keep weekly and all-time totals consistent with the same history.

---

## 4. Architecture

Prefer a simple feature-oriented structure. Do not add a state-management framework unless complexity materially exceeds the needs of this app.

Current feature structure (omitting starter assets and helpers):

```text
.
├── AGENTS.md
├── app.json
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── settings.tsx
│   └── statistics.tsx
├── assets/
│   └── images/
├── design/
│   ├── DESIGN.md
│   └── Calm Pomodoro Timer App Mockup.png
├── src/
│   ├── components/
│   │   ├── ui/
│   │   ├── TimerRing.tsx
│   │   ├── TimerPhaseSwipeArea.tsx
│   │   ├── TimerSwipeIndicator.tsx
│   │   ├── PrimaryTimerButton.tsx
│   │   ├── RoundStatusCard.tsx
│   │   ├── SettingsSection.tsx
│   │   ├── SettingsRow.tsx
│   │   └── StepperControl.tsx
│   ├── features/
│   │   ├── statistics/
│   │   │   ├── MonthContributionGraph.tsx
│   │   │   ├── StatisticsSummary.tsx
│   │   │   └── statistics.ts
│   │   ├── timer/
│   │   │   ├── timer.types.ts
│   │   │   ├── timer.reducer.ts
│   │   │   ├── timer.selectors.ts
│   │   │   ├── timer.logic.ts
│   │   │   ├── timer.phaseSelection.ts
│   │   │   ├── timer.runtime.ts
│   │   │   ├── timer.notification.ts
│   │   │   ├── TimerProvider.tsx
│   │   │   └── usePomodoroTimer.ts
│   │   └── settings/
│   │       ├── settings.types.ts
│   │       ├── settings.defaults.ts
│   │       ├── settings.validation.ts
│   │       └── SettingsProvider.tsx
│   ├── lib/
│   │   ├── database.ts
│   │   ├── notifications.ts
│   │   ├── notification.logic.ts
│   │   ├── ongoingTimerNotification.ts
│   │   ├── haptics.ts
│   │   ├── storage.ts
│   │   └── date.ts
│   ├── theme/
│   │   ├── tokens.ts
│   │   ├── ThemeProvider.tsx
│   │   └── useAppTheme.ts
│   └── utils/
│       └── formatDuration.ts
├── modules/notification-sound/  # Android native notification bridge
└── __tests__/                  # Node .mjs logic and in-memory SQLite tests
```

The tree shows the current feature boundaries. `react-native-google-mobile-ads`, interstitial ad configuration, and `src/lib/ads.ts` remain planned for the AdMob phase; do not describe them as implemented.

Small differences are acceptable if they improve clarity, but do not collapse all logic into screen files.

---

## 5. State Model

### Timer phase

Use an explicit type:

```ts
type TimerPhase = "focus" | "shortBreak" | "longBreak";
```

### Timer status

```ts
type TimerStatus = "idle" | "running" | "paused" | "completed";
```

### Timer state

Track at minimum:

```ts
interface TimerState {
  phase: TimerPhase;
  status: TimerStatus;
  currentRound: number;
  remainingSeconds: number;
  remainingMs: number;
  durationSeconds: number;
  endAtMs: number | null;
  completedAtMs: number | null;
  sessionId: string | null;
  completionHandled: boolean;
}
```

Do not rely on continuously decrementing a number as the source of truth while running. Mobile apps can be backgrounded and JavaScript timers can drift.

When running:

1. On start or resume, calculate and store `endAtMs = Date.now() + remainingMs` to preserve the exact remaining milliseconds.
2. Use a lightweight interval only to refresh the UI.
3. Derive remaining time from `endAtMs - Date.now()`.
4. When the app resumes from background, recalculate from the timestamp.
5. Handle completion exactly once.

Keep millisecond precision across pause/resume, and capture `durationSeconds` when a phase starts so a settings edit cannot change the current ring progress. Persist a validated runtime snapshot with the session ID and completion timestamp. The session ID also prevents replayed focus completions from increasing the daily count twice after a restart.

This timestamp-based approach is mandatory because it prevents significant countdown drift.

---

## 6. Pomodoro Phase Rules

Use deterministic transition logic isolated from UI components.

### Focus completion

If a focus session completes:

- Increment today's completed focus count once.
- If `currentRound < roundsBeforeLongBreak`:
  - next phase = `shortBreak`
  - keep `currentRound` unchanged until the short break completes
- If `currentRound === roundsBeforeLongBreak`:
  - next phase = `longBreak`

### Short break completion

- next phase = `focus`
- increment `currentRound` by 1

### Long break completion

- next phase = `focus`
- reset `currentRound` to 1

### Auto-start behavior

- If a focus phase finishes and `autoStartBreaks` is enabled, immediately start the selected break.
- If a break finishes and `autoStartPomodoros` is enabled, immediately start the next focus session.
- Otherwise transition to the next phase in `idle` state and wait for the user to press Start.

### Reset behavior

Reset means:

- Stop the active timer.
- Cancel any scheduled completion notification.
- Restore the full duration of the current phase.
- Preserve the current round.
- Do not decrement completed-session history.

If a future product requirement needs a full cycle reset, implement it as a separate action instead of changing this rule silently.

`Reset round count` is a separate confirmed Settings action. It sets `currentRound` to 1 without changing the current phase, timer status, remaining time, or completed-focus history. A change to the configured round limit may also clamp the current round.

At a local calendar-day boundary, reset the round to 1 and refresh the daily count from the new day's SQLite records (0 before its first completion), without interrupting the current phase or countdown. Apply this on foreground resume and while the app remains open across midnight. Attribute a focus completion to its completion date; an earlier day's completion must not inflate today's count.

---

## 7. Settings Model

Recommended settings type:

```ts
interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  roundsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  keepAwake: boolean;
  notificationSound: "chime" | "none";
  foregroundAlarm: boolean;
  vibration: boolean;
  silent: boolean;
  dailyGoal: number;
  showGoalBadge: boolean;
  theme: "light" | "dark" | "system";
}
```

Defaults:

```ts
const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartPomodoros: false,
  keepAwake: true,
  notificationSound: "chime",
  foregroundAlarm: false,
  vibration: true,
  silent: false,
  dailyGoal: 8,
  showGoalBadge: true,
  theme: "light",
};
```

Recommended safe ranges:

- Focus: 5–120 minutes, step 5
- Short break: 1–30 minutes, step 1
- Long break: 5–60 minutes, step 5
- Rounds before long break: 1–10, step 1
- Daily goal: 1–20, step 1

All loaded settings must be validated/clamped before use so malformed old storage data cannot break the UI.

`notificationSound: 'chime'` currently means the device's default notification tone, or a custom Android channel tone chosen in system settings. `none` disables app-requested completion sound. Silent overrides sound and vibration; validation stores `foregroundAlarm: false` and `vibration: false` when Silent is enabled. Turning Silent off does not automatically restore those switches.

---

## 8. Persistence

Use `expo-sqlite` as the source of truth for app settings, the timer runtime snapshot, and completed focus history. Keep SQL behind `src/lib/database.ts`, `src/lib/storage.ts`, and the statistics repository function. The local database is `calm-pomodoro.db`.

The Android native notification helper keeps a small local operational mirror of its action and tone state so notification controls work while JavaScript is suspended. It is not a statistics store. Completed-focus records and the JavaScript app's canonical settings/runtime values live in SQLite.

Tables:

- `app_state`: validated settings and the compact current timer snapshot.
- `focus_sessions`: one row per completed focus session, keyed by the timer session ID. Store the completion timestamp, its local `YYYY-MM-DD` date key, and captured duration in seconds.
- `legacy_daily_counts`: count-only totals imported from the old AsyncStorage daily progress value. These have no known focus duration.

On first database initialization, import the old AsyncStorage settings, daily count, and runtime snapshot once, then remove the old keys after committing the migration marker. Preserve the old daily progress's last session ID as a count-only `focus_sessions` row so a pending completion replay can fill its duration without increasing the count twice. Earlier days have no recoverable history beyond the one saved legacy day.

At local midnight, today's query returns zero for a day without completions and the round resets to 1 without changing the active countdown. Attribute a focus completion to its completion date, even when the timer started on the previous day. Do not store a second daily count for new completions; derive counts from the unique session rows plus legacy count-only data.

Validate settings and the runtime snapshot on restore. A running snapshot past its deadline becomes pending completion. Commit the focus session row and next timer snapshot in one SQLite transaction before advancing the in-memory state. A repeated session ID cannot increment statistics twice. Keep only the current timer snapshot, not a log of timer ticks.

---

## 9. Active Timer and Settings Changes

Avoid surprising behavior.

If the user changes a duration while its phase is **idle**, update the displayed timer immediately.

If the user changes a duration while the timer is **running or paused**, do not mutate the current countdown. Apply the new duration the next time that phase starts.

Round-count changes should be applied safely to future transitions. Clamp `currentRound` if necessary after a settings change.

---

## 10. Notifications

Use local notifications only.

When a timer starts:

- Request notification permission on first timer start rather than app launch.
- On iOS, schedule one local completion notification for the expected end time.
- On Android, show a native ongoing countdown notification while running or paused. It has Pause, Resume, and Cancel actions that work while JavaScript is suspended; native state is reconciled when the app resumes. Cancel resets the current phase's timer while preserving its round and completed-focus count.
- Android schedules a native alarm for background expiry, with an inexact fallback when exact-alarm access is unavailable. On expiry, remove the ongoing notification and show a completion notification if permitted and the app is not foregrounded.
- For Android background completion, give one notification-usage vibration pulse when Vibration is on and the app and completion channel can post notifications. Keep the app-created completion channel's automatic vibration off, and avoid a second pulse if the user enables channel vibration in system settings.
- Pause/reset/cancel must remove stale completion scheduling. Resume must use the new deadline.

When a session completes in the foreground:

- Show the in-app transition immediately.
- Use haptics/vibration if enabled and not silenced.
- Play the device-selected tone only if the separate `foregroundAlarm` setting is enabled and sound is allowed. This setting defaults to off.
- Suppress the ordinary foreground notification banner and avoid duplicate foreground/background completion feedback.

Notification content should be concise:

- Focus complete → `Focus session complete` / `Time for a short break.` or `Time for a long break.`
- Break complete → `Break complete` / `Ready for another focus session?`

`silent` should override app-triggered sound and vibration preferences.

On Android 8.0+, the sound row opens the system notification-tone picker and shows the selected sound name when available. The app's Default/None choice is the fallback elsewhere. Android notification channels cannot change sound after creation, so a new audible completion channel is created for a newly selected tone and the previous channel is retired. Test changed sound and vibration preferences on a device. Foreground alarm playback uses the selected Android channel tone; iOS uses an immediate local notification with the default tone and no banner when permitted.

The local Android Expo module requires a native development/build install; Expo Go cannot validate its ongoing notification actions or channel sound behavior.

Respect operating-system permission state. Never crash or block the timer if notifications are denied.

---

## 11. Keep Awake

If `keepAwake` is enabled:

- Keep the device awake only while the timer is actively running and the app is foregrounded.
- Release keep-awake when paused, completed, reset, or unmounted.

Do not keep the phone awake globally just because the preference is enabled.

---

## 12. Timer Ring

Implement the ring with `react-native-svg`.

Expected behavior:

- Neutral track circle underneath.
- Green progress arc above it.
- Rounded stroke caps.
- Start the arc at 12 o'clock (`-90deg` rotation).
- Remaining-time ratio drives the visible progress.
- Clamp progress to `[0, 1]`.
- Avoid heavy per-frame animation. A one-second update cadence is sufficient.

The screenshot is aesthetic guidance; timer correctness has priority. Do not hard-code a decorative progress value that contradicts the remaining time.

---

## 13. Navigation

Use Expo Router.

Routes:

```text
/            -> Pomodoro Timer
/settings    -> Settings
/statistics  -> Statistics
```

The Timer screen Stats button pushes `/statistics`.

When the user leaves Statistics to return to Timer, attempt at most **one AdMob interstitial** for that user-initiated return event. Start loading the interstitial only for the current Statistics visit after consent permits ad requests. When Back is triggered:

- Guard the transition immediately so repeated taps cannot trigger duplicate ads or navigation.
- If an eligible interstitial is already loaded, show it once and return to Timer after dismissal.
- If the ad is not loaded, cannot be shown, consent does not allow an ad request, the device is offline, or showing fails, return to Timer immediately.
- Never wait on the Statistics screen for an interstitial to finish loading.
- Android hardware Back must use the same guarded return path.
- If a native swipe-back gesture cannot be intercepted reliably, disable that gesture for the Statistics route only and use the compact in-screen Back control.
- Keep the Timer provider/runtime mounted and accurate while Statistics or the interstitial is visible.

The Timer screen Settings button pushes `/settings`. Do not show ads when navigating to or from Settings.

The Settings screen should use native-feeling back navigation. If a visible back button is added, match the visual language in `DESIGN.md` and do not introduce a large default navigation header that conflicts with the reference.

Prefer a custom/transparent route header or no route header with safe-area-aware screen content.

---

## 14. Theme System

All colors, radii, spacing, typography, shadows, and component metrics must come from reusable theme tokens described in `design/DESIGN.md`.

Do not scatter raw hex codes through components.

Default theme: Light.

Dark and System themes are implemented. Components must consume semantic tokens rather than branching on colors locally; System follows the device color scheme.

---

## 15. AdMob Strategy

Use `react-native-google-mobile-ads`.

Important: AdMob requires native configuration and therefore a development build / EAS build. It is not a feature to validate exclusively inside Expo Go.

### v1 ad format

Use **interstitial ads only**.

Do not implement:

- banner ads
- rewarded ads
- rewarded interstitials
- app-open ads
- native ads
- any other ad format

Do not reserve ad space in the Timer, Settings, or Statistics layouts.

### The only allowed placement

The only permitted ad opportunity is a user-initiated navigation from **Statistics back to Timer**.

Behavior:

- Entering Statistics never shows an ad.
- Timer → Statistics never shows an ad.
- Navigating to or from Settings never shows an ad.
- App launch/resume never shows an ad.
- Timer start, pause, resume, reset, focus/break completion, phase transitions, and notification actions never show an ad.
- Timer completion must never trigger an interstitial.

For each Statistics visit:

1. After consent state permits ad requests, begin loading one interstitial for that visit.
2. Keep Statistics fully usable while it loads.
3. When the user initiates Back, guard the return immediately.
4. If the interstitial is already loaded and eligible, show it once.
5. After dismissal, return to Timer.
6. If it is not loaded, unavailable, disallowed by consent, offline, or fails to show, return to Timer immediately.
7. Never keep the user on Statistics waiting for the ad to load.
8. Dispose/reset the per-visit interstitial state after the return completes. A later Statistics visit may load a fresh interstitial.

Repeated Back taps must not produce multiple ad shows or duplicate navigation. Android hardware Back must use the same guarded behavior. If native swipe-back cannot be intercepted reliably, disable it for Statistics only.

The running timer must not be paused, reset, recreated, rescheduled, or otherwise changed because an interstitial is loading or visible.

### Development safety

- Use Google's official **test interstitial ad unit ID** in development.
- Store the production interstitial ad unit ID in environment-backed configuration.
- Never use or click production ads during testing.
- AdMob app IDs are native-build configuration; configure them through the package's Expo config plugin using its current documented schema.
- Do not guess obsolete plugin keys or event APIs. Verify the installed package version's documentation during implementation.
- Test the actual interstitial presentation in a native development build.

### Privacy / consent

Before production release:

- Implement the consent flow required for applicable regions using the current Google UMP/consent tooling exposed by the ads package or recommended by Google.
- Do not request/show an interstitial when consent state does not allow an ad request.
- The app's timer, settings, and statistics must remain fully usable when ads cannot be requested.
- Provide a privacy policy URL in store metadata.
- Ensure store privacy/data-safety declarations match the actual SDK behavior.

---

## 16. Suggested Dependencies

Keep dependencies minimal and Expo-compatible.

Core runtime dependencies may include:

```text
expo-router
react-native-safe-area-context
react-native-screens
react-native-svg
expo-sqlite
@react-native-async-storage/async-storage
expo-notifications
expo-keep-awake
expo-haptics
react-native-google-mobile-ads
expo-dev-client
```

Use the versions compatible with the project's installed Expo SDK. Prefer `npx expo install` where appropriate.

Do not add a UI framework for this three-screen app unless explicitly requested. The visual system is specific enough that small custom components will be simpler and more accurate.

---

## 17. Component Responsibilities

### `TimerRing`

Owns presentation only:

- progress arc
- phase label
- formatted timer
- decorative leaf
- phase swipe indicator

It delegates gesture, screen-reader, and web keyboard input to `TimerPhaseSwipeArea`. Phase-selection logic lives in `timer.phaseSelection.ts`, and the reducer owns timer state transitions.

### `PrimaryTimerButton`

Props should describe state (`Start`, `Pause`, `Resume`) and action.

Use a large accessible hit target and display the matching icon.

### `RoundStatusCard`

Shows:

- `Round`
- `currentRound of roundsBeforeLongBreak`
- `Next`
- next phase label and duration

### `SettingsSection`

Provides:

- uppercase section label
- rounded card container
- row grouping

### `SettingsRow`

Supports:

- title
- optional subtitle
- trailing switch / stepper / value / chevron
- separator when needed

### `StepperControl`

- Minus and Plus controls
- Disabled state at min/max
- 44x44 minimum interactive hit areas even if visual buttons look smaller
- Accessibility labels such as `Decrease focus duration`

---

## 18. Responsive Layout Rules

Design for typical phone widths from about 320–430 dp.

Timer screen:

- Use a centered max-width content column.
- Compute timer-ring diameter responsively rather than hard-coding for one iPhone size.
- Keep the full ring visible above the primary button.
- If vertical space is constrained, reduce decorative gaps before shrinking interactive controls.
- End with the round status card and standard bottom padding, without a nature footer.

Settings screen:

- Always scroll.
- Maintain consistent horizontal padding.
- Do not let value labels collide with steppers.
- Support long accessibility text without rendering unusable controls.

Tablets are not a primary v1 target, but content should remain centered with a sensible max width rather than stretching edge-to-edge.

---

## 19. Accessibility

Required minimums:

- Touch targets at least 44x44 points/dp where practical.
- Meaningful `accessibilityLabel` for icon-only controls.
- Timer value announced as a timer rather than as punctuation-heavy text when possible.
- Switches expose their state.
- Do not use color as the only state indicator.
- Preserve adequate text contrast.
- Support font scaling without critical clipping.
- Respect Reduce Motion where animation is added.

Example labels:

- Stats icon → `Open statistics`
- Settings icon → `Open settings`
- Reset icon → `Reset current timer`
- Primary action → `Start focus timer`, `Pause focus timer`, etc.
- Progress ring → not separately focusable if it duplicates the timer value.

---

## 20. Error Handling

The timer must remain usable if optional platform features fail.

Graceful fallback cases:

- Notification permission denied → timer still works.
- Interstitial unavailable, not loaded, disallowed by consent, offline, or show failure → return from Statistics to Timer immediately without blocking navigation or changing the timer.
- SQLite read fails → use validated defaults and keep the timer usable.
- Invalid persisted JSON → ignore/reset only the malformed value.
- Haptics unavailable → continue silently.
- Ad consent SDK unavailable in development → do not crash the app.

Avoid modal error spam for non-critical failures.

---

## 21. Testing Strategy

### Unit tests — required

Test pure logic thoroughly:

- Duration formatting
- Focus → short break
- Focus round N → long break when threshold reached
- Short break → next focus round
- Long break → round 1 focus
- Auto-start on/off behavior
- Completion handled once
- Reset behavior
- Confirmed round-only reset, which leaves the current timer and daily count intact
- Settings clamping/validation
- Local-date daily reset logic
- Cross-midnight round reset while preserving an active countdown
- Remaining-time calculation from timestamps
- Runtime restore and replay-safe completion accounting
- SQLite migration, unique focus completion rows, seven-day and current-month statistics, and confirmed history clearing
- Full-month local date generation for 28/29/30/31-day months, leap years, and month/year boundaries
- Fixed focus-time contribution bands at zero, under 1 hour, 1–under 2 hours, 2–under 3 hours, and 3+ hours, covering the exact second before and at each threshold
- Equal session counts with different captured durations produce the appropriate time-based intensity, while count-only legacy rows stay neutral
- Monthly legacy counts, zero-count days, month rollover, and history clearing without changing weekly totals
- Native notification action reconciliation and foreground/background feedback selection

### Component tests — recommended

Using React Native Testing Library:

- Start button changes state correctly
- Pause/resume behavior
- Settings stepper updates value
- Switches update value
- Settings persistence on remount
- Timer labels render correctly for each phase
- Monthly day selection exposes the date, recorded completed focus time, and session count and updates its selection details

### Device checks — required before release

Test on at least:

- One Android device/emulator
- One iOS simulator/device if iOS is a release target
- Small phone height
- Modern large phone
- Background/resume
- Locked screen during active countdown
- Notification denied
- Notification granted
- Android notification actions during background/suspension and after process restart
- Android custom/default/none channel sound and independent vibration behavior
- Foreground alarm on/off and silent override on Android and iOS
- Offline mode
- Airplane mode
- Ad test interstitial configuration
- Statistics → Timer with a loaded test interstitial: one show, dismissal, then one return
- Statistics → Timer when the interstitial is not loaded: immediate return with no wait
- Interstitial show failure/offline/consent-unavailable fallback: immediate return
- Repeated Statistics Back taps: at most one ad show and one navigation
- Android hardware Back from Statistics follows the same guarded behavior
- No ads on Timer → Statistics, Settings navigation, app launch/resume, or timer completion
- Active timer remains accurate while Statistics and the interstitial are visible
- Statistics after a legacy-data upgrade, across midnight, and after process restart
- Monthly graph across month rollover, after clearing, in Light/Dark/System themes, and on small/large phones with larger accessibility text
- Monthly day selection and horizontal scrolling reveal every day while preserving accessible labels and 44 dp touch targets

The current repository does not yet contain the AdMob dependency, interstitial helper, consent flow, or native ad IDs. Keep the Phase 5 exit criteria as a release gate rather than assuming they pass from the JavaScript tests.

---

## 22. Quality Gates

Before declaring a task complete, run the relevant checks.

At minimum:

```bash
npx tsc --noEmit
npm run lint
npm test
```

If the project uses different scripts, use the project's actual equivalents.

For UI changes:

- Manually compare against `design/Calm Pomodoro Timer App Mockup.png`.
- Verify spacing, hierarchy, shape, color, and density against `design/DESIGN.md`.
- Check at small and large phone sizes.

Do not suppress TypeScript errors with `any` unless unavoidable and documented.

---

## 23. Implementation Phases

### Phase 0 — Project foundation

1. Confirm Expo + TypeScript project works.
2. Add Expo Router if not already configured.
3. Add core dependencies using Expo-compatible versions; the AdMob dependency belongs to Phase 5.
4. Add strict TypeScript and linting.
5. Add `design/DESIGN.md` and the reference image at the expected paths.
6. Set up theme tokens.

Exit criteria:

- App launches.
- `/` and `/settings` routes work.
- TypeScript and lint checks pass.

### Phase 1 — Static UI fidelity

Implement each screen's static UI before wiring its behavior. The app has Timer, Settings, and Statistics screens.

Timer:

- Header
- Timer ring
- Timer text
- Primary and reset buttons
- Round card

Settings:

- All five sections
- Rows, separators, switches, steppers, and chevrons

Statistics:

- Today, seven-day chart and weekly summary, current-month contribution graph, and all-time cards
- History-clear row and confirmation dialog

Exit criteria:

- The app visually resembles the supplied reference closely before timer logic is introduced.
- Layout remains stable on small and large phones.

### Phase 2 — Settings state and persistence

1. Create typed settings model.
2. Implement defaults and validation.
3. Add Settings Provider/context.
4. Load once at app start.
5. Persist updates.
6. Wire steppers, switches, and theme choice.

Exit criteria:

- Closing/reopening the app preserves settings.
- Invalid stored values fall back safely.

### Phase 3 — Timer engine

1. Implement reducer/state machine.
2. Implement timestamp-based countdown.
3. Add start/pause/resume/reset.
4. Add phase transitions.
5. Add round tracking.
6. Add daily focus completion count, goal badge selector, and local-day round reset.
7. Add app-state resume correction and validated runtime restoration.
8. Make completion replay-safe with a session ID.

Exit criteria:

- No visible drift after backgrounding.
- Transitions match the rules in this document.
- Completion cannot be counted twice.

### Phase 4 — Platform behavior

1. Add iOS scheduled completion notifications and Android ongoing native countdown controls/background expiry.
2. Add independent background notification sound, optional foreground alarm, and vibration/haptics behavior.
3. Add silent override and Android channel sound selection.
4. Add keep-awake behavior.
5. Handle permission denial and missing native modules gracefully.

Exit criteria:

- Background completion is communicated where permissions allow.
- Pause/reset correctly cancel stale notifications.

### Phase 5 — AdMob

1. Add `react-native-google-mobile-ads`.
2. Add Expo native config using the installed package's current documentation.
3. Set up development builds.
4. Use Google's official test interstitial ID in development and environment-backed production IDs.
5. Add consent/privacy handling for production readiness.
6. Add a small interstitial helper with per-Statistics-visit loading and a one-show guard.
7. Integrate the single allowed placement on Statistics → Timer return, including the visible Back control and Android hardware Back.
8. If the interstitial is unavailable, not loaded, disallowed by consent, offline, or fails to show, navigate to Timer immediately without waiting.
9. Verify that no banner, rewarded, rewarded-interstitial, app-open, native, or other ad format is implemented.
10. Verify that the active timer remains accurate while Statistics and the interstitial are visible.

Exit criteria:

- A test interstitial can show at most once on a Statistics → Timer return in a native development build.
- Dismissal returns to Timer exactly once.
- Not-loaded/failure/offline/consent-unavailable paths return to Timer immediately.
- No other navigation or timer event shows an ad.
- The app remains fully usable when ads cannot load.

### Phase 6 — Polish and release hardening

1. Accessibility pass.
2. Small-device layout pass.
3. Verify the implemented Light, Dark, and System themes, including device color-scheme changes in System mode.
4. Animation polish.
5. Unit/component test completion.
6. Production IDs/config validation.
7. Store icon/splash/privacy metadata.

Exit criteria:

- All quality gates pass.
- Core timer works fully offline.
- No blocker depends on a server.

### Statistics expansion — Local history

1. Add `expo-sqlite` and migrate existing AsyncStorage values once.
2. Keep validated settings and the current runtime snapshot in SQLite.
3. Record completed focus sessions by unique session ID in the same transaction as the next timer snapshot.
4. Add the `/statistics` route with today, seven-day, weekly, current-month contribution, and all-time views.
5. Add a confirmed Clear statistics action; it must preserve settings and the active timer.

Exit criteria:

- Statistics and the timer's daily-goal progress agree after completion, clearing, midnight, and restart.
- A replayed completion cannot create a second session.
- Legacy counts survive migration without fabricated focus time.
- The monthly grid includes every local-calendar day and uses fixed completed-focus time bands from canonical SQLite history, preserving each duration's color meaning across months.
- The screen is readable and scrollable on small phones and follows `design/DESIGN.md`.

---

## 24. Timer Screen Acceptance Criteria

The Timer screen is complete when all of the following are true:

- It visually follows the reference and `DESIGN.md`.
- Current phase is visible.
- Countdown is formatted as `MM:SS`.
- Timer ring matches remaining progress.
- Start/Pause/Resume action is obvious.
- Reset works.
- Round card correctly reports current round.
- `Next` correctly predicts the next phase and duration.
- The timer ring shows the phase and countdown, with today's completed focus count always visible above the ring.
- The optional goal badge and divider appear beside the count only when enabled and today's count reaches the configured goal.
- Settings can reset the round to 1 with confirmation without resetting the active timer or daily total.
- Stats icon immediately left of Settings opens Statistics; returning preserves the running timer.
- Navigating to Settings and back does not incorrectly reset a running timer.
- Background/resume does not introduce meaningful countdown drift.
- Completion happens once.
- Active timer survives routine screen navigation.

---

## 25. Settings Screen Acceptance Criteria

The Settings screen is complete when:

- All listed settings are visible and interactive.
- Stepper values respect minimum and maximum constraints.
- Switches use correct persisted values.
- Silent mode consistently overrides sound/vibration behavior.
- Foreground Alarm, Show goal badge, and Reset round count behave as described above.
- Android's sound row opens the system notification-tone picker on supported devices and displays the selected tone when available.
- Settings survive app restart.
- Section/card styling matches the reference.
- Screen scrolls on smaller phones.
- All controls are accessible.

### Statistics Screen Acceptance Criteria

- The Timer header opens Statistics directly, and its back button returns to Timer.
- Today shows completed sessions against the current daily goal and known completed focus time.
- The last seven local calendar days show a selectable, accessible session count chart.
- `This Month` appears below the weekly summary with a contribution box for every day of the current local-calendar month, including leap days and zero-count days.
- Monthly intensity uses fixed recorded focus-time bands (0, under 1 hour, 1–under 2 hours, 2–under 3 hours, 3+ hours) with a compact Less/More swatch legend, neutral zero-time boxes, and muted upcoming days. The legend exposes the time bands to screen readers. Counts, other days' durations, and settings do not change these bands.
- Selecting a monthly box reveals its date, recorded completed focus time, and session count; screen-reader labels expose the same information, and narrow layouts allow horizontal scrolling with 44 dp day targets.
- Monthly and weekly day/period summaries use the same shared components, centered date/count/time caption, separator, column order, typography, colors, and spacing; monthly active days show `N of D` for the full month.
- Monthly focus-time/session/active-day totals refresh after completion, local-day/month rollover, foreground return, and clearing. Migrated count-only history contributes sessions and active days without fabricated time or intensity.
- Weekly totals, active days, and all-time totals match the SQLite rows.
- Empty data displays a calm, useful message.
- Confirmed clearing removes history and today's count while preserving the active timer and settings.
- Count-only legacy data is identified without inventing focus duration.
- The screen scrolls and remains usable on a small phone.

---

## 26. Performance Requirements

This app should feel instant.

Guidelines:

- Avoid unnecessary global re-renders every timer tick.
- Keep the one-second timer refresh localized to timer presentation.
- Memoize expensive SVG/layout calculations only if profiling indicates a need.
- Do not add large animation frameworks solely for small transitions.
- Keep image assets optimized.
- Avoid network dependencies for core behavior.

The timer must work without internet access. When offline or when an interstitial is unavailable, Statistics → Timer navigation must continue immediately without waiting and without affecting timer accuracy.

---

## 27. Coding Style Rules for AI Assistants

When modifying this repository:

1. Read this file and `design/DESIGN.md` before implementation.
2. Inspect existing code before creating parallel abstractions.
3. Prefer small, focused components.
4. Put business logic in pure functions/reducers/hooks, not JSX.
5. Use TypeScript types explicitly at module boundaries.
6. Use semantic design tokens instead of raw styling values.
7. Do not add dependencies when a small local implementation is sufficient.
8. Do not introduce network/backend code for core timer behavior.
9. Preserve existing working behavior unless the task explicitly changes it.
10. Add or update tests when changing timer transitions or persistence logic.
11. Run the quality gates before finishing.
12. Mention any untested native-only behavior clearly in the completion summary.

When uncertain between visual fidelity and timer correctness, preserve timer correctness first, then adjust presentation without compromising state behavior.

---

## 28. Definition of Done

v1 is done when a user can:

- Open the app offline.
- Start a 25-minute focus session.
- Pause and resume it.
- Background the app and return without losing accurate remaining time.
- Receive a completion signal when permissions allow.
- Continue into short/long breaks according to configured rounds.
- See today's completed focus count above the Timer ring and in Statistics, with the optional goal badge beside the Timer count after meeting the daily target.
- Review today's, seven-day, current-month contribution, and all-time completed focus statistics stored locally in SQLite.
- Clear statistics with confirmation without resetting the timer or settings.
- Reset the round count independently of the current timer and completed-focus count.
- Change all settings shown in the reference UI.
- Choose whether foreground completion plays an alarm, and use Android's ongoing timer notification controls where supported.
- Reopen the app and retain preferences.
- See a visually calm interface closely matching the supplied design reference.
- Use the app without an account or network connection.
- When eligible and already loaded, see at most one properly integrated AdMob interstitial while returning from Statistics to Timer in a production-capable native build; if no ad is ready, return immediately with no delay. No other ad format or placement is part of v1.

Do not expand beyond this definition without an explicit product decision.
