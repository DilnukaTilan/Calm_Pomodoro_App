# DESIGN.md — Calm Pomodoro Design System

## 1. Purpose

This document defines the visual system for the Calm Pomodoro app. It should be used by designers and AI coding assistants as the source of truth for layout, spacing, color, typography, component styling, responsive behavior, and interaction tone.

The goal is not to copy individual pixels mechanically. The goal is to reproduce the **same calm visual language and hierarchy** consistently across the product.

---

## 2. Reference UI

Primary reference image:

![Calm Pomodoro Timer App Mockup](./Calm%20Pomodoro%20Timer%20App%20Mockup.png)

Repository path:

```text
design/Calm Pomodoro Timer App Mockup.png
```

The reference establishes the product's intended character:

- warm off-white background
- generous breathing room
- soft botanical greens
- nearly black navy/charcoal text
- large circular timer as the visual focus
- rounded white cards
- very light separators
- restrained shadows
- small uppercase section labels
- rounded iOS-like controls
- small botanical accents in the header and timer ring

Do not render the screenshot itself inside the app. It is a design reference only.

The implemented UI extends the mockup with an optional daily-goal badge, a round-count reset row, a foreground Alarm switch, a Show goal badge switch, and a Statistics route reached through the Timer header. Apply the same quiet hierarchy and grouped-card styling to these additions. The code in `src/theme/tokens.ts` is the current token implementation; update this document and that file together when changing the visual system.

---

## 3. Design Principles

### Calm before clever

The interface should reduce cognitive load. Avoid decorative complexity, aggressive color, excessive animation, and crowded controls.

### One dominant action

On the Timer screen, the countdown and primary Start/Pause/Resume button must dominate. Everything else is secondary.

### Soft structure

Use spacing, grouped cards, subtle borders, and gentle tonal changes instead of heavy outlines or strong shadows.

### Nature as an accent

Botanical green and the small leaf marks communicate calm. Nature elements should remain subtle and must never compete with the timer.

### Familiar controls

Switches, steppers, chevrons, and buttons should feel native and immediately understandable.

### Scalable tokens

Components consume semantic tokens. Avoid copying one-off hex values, border radii, and spacing numbers directly into screens.

---

## 4. Visual Direction Summary

The default Light theme should feel like:

- background: warm ivory, not pure gray
- surfaces: soft white
- text: deep charcoal with a slight navy cast
- accent: desaturated forest/sage green
- borders: barely visible warm gray
- disabled/secondary UI: pale neutral gray
- shadows: diffuse and low contrast

Avoid:

- saturated emerald green
- pure black across large UI areas
- blue default system accents
- thick borders
- sharp corners
- glassmorphism
- neon gradients
- strong drop shadows

---

## 5. Color Tokens

The following values are starting tokens derived visually from the reference. Fine-tuning by a few RGB values is acceptable after comparing on real devices.

### Light theme

```ts
export const lightColors = {
  canvas: '#F7F5F0',
  canvasElevated: '#FAF9F6',
  surface: '#FFFEFC',
  surfaceSoft: '#F6F5F1',
  surfacePressed: '#F0EFEA',

  textPrimary: '#19212D',
  textSecondary: '#737984',
  textTertiary: '#969AA1',
  textOnAccent: '#FFFFFF',
  primaryActionText: '#FFFFFF',
  contributionText: '#141815',

  accent: '#5F9270',
  accentStrong: '#4F7E5E',
  accentSoft: '#DDE9DF',
  accentMuted: '#86A98E',

  ringTrack: '#DDDEDB',
  divider: '#E8E7E3',
  controlInactive: '#D9DBD9',
  controlFill: '#F4F3EF',

  shadow: 'rgba(35, 40, 35, 0.10)',
  overlay: 'rgba(20, 24, 28, 0.28)',

  success: '#5F9270',
  warning: '#B38A4A',
  error: '#B85E5E',
} as const;
```

### Dark semantic palette

Dark and System themes are implemented extensions. Dark mode is not defined by the reference image, so preserve the same hierarchy and contrast rather than treating it as a pixel-match target.

```ts
export const darkColors = {
  canvas: '#141815',
  canvasElevated: '#191E1A',
  surface: '#202521',
  surfaceSoft: '#262C27',
  surfacePressed: '#2D342E',

  textPrimary: '#F4F4EF',
  textSecondary: '#B8BDB8',
  textTertiary: '#8F9690',
  textOnAccent: '#FFFFFF',
  primaryActionText: '#141815',
  contributionText: '#141815',

  accent: '#78A986',
  accentStrong: '#8AB796',
  accentSoft: '#2B4031',
  accentMuted: '#668D70',

  ringTrack: '#343A35',
  divider: '#343A35',
  controlInactive: '#4A504B',
  controlFill: '#2B302C',

  shadow: 'rgba(0, 0, 0, 0.28)',
  overlay: 'rgba(0, 0, 0, 0.50)',

  success: '#78A986',
  warning: '#C99B59',
  error: '#D27777',
} as const;
```

### Color usage rules

- `canvas` fills screens.
- `surface` fills cards and compact controls.
- `accent` is the primary active green.
- `accentStrong` is suitable for the primary button and pressed states.
- `primaryActionText` is the primary-button label/icon color. It is white in Light and dark in Dark for contrast against each theme's accent button.
- `contributionText` keeps day numbers legible on mid-intensity monthly contribution boxes; the strongest box uses `primaryActionText`, while neutral and soft boxes use `textPrimary`.
- `ringTrack` is the unfilled timer track.
- `textPrimary` also colors the fixed start marker's border, matching the timer numbers in every theme.
- `divider` is for internal settings-row separators.
- Never use `textSecondary` for important action labels.
- Avoid using error red unless there is a genuine destructive/error state.

---

## 6. Typography

Use the system font stack for a lightweight native feel and to avoid unnecessary font assets.

- iOS: system San Francisco family
- Android: system sans-serif / Roboto-equivalent

Do not force an iOS-only custom font on Android.

Recommended type scale:

```ts
export const typography = {
  displayTimer: {
    fontSize: 64,
    lineHeight: 70,
    fontWeight: '400',
    letterSpacing: -2.0,
  },
  screenTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  appTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  sectionLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1.4,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
  },
  bodyMedium: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  button: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '500',
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
  micro: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
} as const;
```

The current theme also defines compact app-title, subtitle, and card-value styles for narrow phones. Use those styles only when width makes the default text collide; keep the timer digits dominant.

### Typography rules

- Timer digits use tabular/monospaced numeric variants when available so the width does not jump each second.
- Main headings are bold but not extra-bold.
- Settings section labels are uppercase and letter-spaced.
- Secondary text is visibly quieter, not simply smaller.
- Avoid more than three font weights on one screen.

---

## 7. Spacing System

Use a 4-point base grid.

```ts
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  display: 64,
} as const;
```

Core layout defaults:

- Screen horizontal padding: 24
- Compact phone horizontal padding: 20
- Gap between major Timer blocks: 24–32
- Settings section gap: 24
- Card internal horizontal padding: 16
- Row vertical content padding: approximately 12–14

Prefer reducing large decorative gaps on small screens before reducing touch targets.

---

## 8. Radius Tokens

```ts
export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;
```

Usage:

- Settings cards: `md` to `lg`
- Primary timer button: `pill`
- Reset button: `pill`
- Compact stepper group: `sm`
- Small plus/minus segments: `sm`

Corners should feel soft but not toy-like.

---

## 9. Border and Divider Tokens

```ts
export const borders = {
  hairline: 1,
  control: 1,
  timerRing: 12,
} as const;
```

Rules:

- Settings cards generally do not need a visible external border if surface contrast is sufficient.
- Internal row separators use a single subtle hairline.
- Timer ring stroke should visually resemble the thick, rounded ring in the reference.

---

## 10. Shadow System

The reference uses extremely soft depth.

Recommended shadow levels:

### `shadow.none`

Most cards can rely on surface contrast without a shadow.

### `shadow.soft`

Use sparingly for the primary button or floating circular control.

Suggested React Native values:

```ts
const softShadow = {
  shadowColor: '#232823',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};
```

Do not stack multiple heavy shadows.

---

## 11. Iconography

Use the shared `AppIcon` component, which renders `expo-symbols`' `SymbolView` with platform-specific glyph names. Keep botanical artwork in the existing `BotanicalLeaf` component and supplied image assets.

Suggested conceptual icons:

- App identity: leaf
- Settings: settings outline
- Start: play
- Pause: pause
- Resume: play
- Reset: refresh / arrow counter-clockwise
- Navigation: chevron
- Increment: plus
- Decrement: minus

Icon style:

- mostly outline icons
- rounded geometry
- 1.5–2 px visual stroke equivalent
- `textPrimary` for neutral icons
- `primaryActionText` on primary green buttons (white in Light, dark in Dark)
- green for botanical decoration

Avoid mixing multiple icon families unless a specific glyph is missing.

### Launch artwork

Use the same botanical leaf silhouette as the Timer screen for the launcher icon and splash screen. The launcher icon places the sage leaf on a soft green disk over the warm ivory canvas. The splash screen centers the leaf above `Pomodoro`, using `canvas` and `textPrimary` in Light mode and their Dark counterparts in Dark mode. Keep the mark and wordmark quiet and legible at small native splash sizes. The PNG assets and `design/Splash Screen Preview.png` are generated by `scripts/generate-brand-assets.py`.

---

## 12. Timer Screen Layout

### Safe-area shell

- Background: `canvas`
- Horizontal padding: 24
- Top content begins below the safe area.
- Center main content within a max width around 430 dp.

### Header

Visual structure:

```text
[leaf] Pomodoro                [stats][settings]
       Focus today. A calmer tomorrow.
```

Suggested metrics:

- Leaf: 28–30
- App title: `appTitle`
- Subtitle: 14–15, `textSecondary`
- Stats icon immediately left of Settings; both touch targets are at least 44x44.
- Stats opens `/statistics`; Settings opens `/settings`.
- Visual icon size: approximately 26

Header should feel aligned, airy, and not like a traditional navigation bar.

### Timer ring block

The ring is the dominant visual object.

Recommended diameter:

```ts
const ringDiameter = clamp(screenWidth - 80, 250, 330);
```

Treat this as guidance; exact values should be verified on device.

Within the ring:

1. Small uppercase phase label
2. Large countdown
3. Decorative leaf mark below the digits

Above the ring, show today's completed focus-session count as `N sessions today` (`1 session today` for a single completion). Use `caption` and `textSecondary`, with a screen-reader label identifying completed focus sessions. Keep the count visible even when the goal badge is hidden. Counts continue to appear in Statistics as well.

When `showGoalBadge` is on and today's completed focus count reaches `dailyGoal`, show a small rounded `Today’s Goal` badge beside the count, separated by a thin vertical `divider`. Use the supplied green-circle/black-check image before the badge text: `assets/images/goal-checkmark.png` without tinting it, with `accentSoft` behind the badge and `accentStrong` text. Center the row above the ring with an 8 dp gap on each side of the divider and 12 dp below the row. Reserve a minimum row height of 40 dp so the ring stays in place when the badge appears. Allow text to wrap at larger accessibility sizes. Keep both elements secondary to the countdown. Hide the badge and divider when the setting is off or the local-day count resets.

Internal placement:

- Center the countdown's line box vertically within the ring.
- Use the same 20 dp `timerContentGap` between the session label and countdown, and between the countdown and leaf.
- Keep equally sized flexible regions above and below the countdown so the leaf and swipe indicator do not shift the time away from the center.

Do not make the internal leaf interactive.

Keep the phase label, countdown, and leaf inside the ring at all system text sizes. Below a 265 dp ring diameter, use 55 dp timer digits with the standard 70 dp line height and reduce both internal gaps equally to 16 dp (`spacing.base`) so the swipe indicator stays clear of the ring. Keep the phase-label letter spacing at every ring size.

The timer ring also selects the session type. A left swipe cycles Focus Session → Short Break → Long Break → Focus Session; a right swipe reverses the order. Accept a deliberate horizontal swipe starting inside the circle, and leave vertical gestures available for scrolling. Inside the ring, below the leaf, show a quiet swipe indicator: three 4 dp dots in session order, centered in a 14 dp-high row. The selected session uses a 12 dp-wide pill in `accentStrong`; inactive dots use `ringTrack`. Separate the indicator from the leaf by 8 dp. Hide these decorative shapes from accessibility. Screen readers can use the ring's next/previous adjustable actions; web keyboards use Left/Right arrows.

Manual selection stops an unfinished countdown, cancels its completion notification, and loads the selected phase's full configured duration in the idle state. It preserves the round and completed-focus history, and does not auto-start the selected phase. A phase that has already expired finishes its normal completion handling before another manual selection is accepted. Starting a selected phase creates a fresh session ID.

### Ring styling

- Track: `ringTrack`
- Progress: `accent`
- Stroke width: about 12–14 depending on diameter
- Rounded stroke caps
- Green progress starts at 12 o'clock
- While running or paused, show a small green marker with a border that matches the timer numbers at the 12 o'clock start point. Keep it fixed as progress changes, and hide it when the timer resets to idle.

### Primary actions

Horizontal structure:

```text
[       Start / Pause / Resume       ]  [ reset ]
```

Primary button:

- Height: 64–72
- Width: flexible, approximately 230–260 on a 390-width phone
- Radius: pill
- Fill: `accentStrong`
- Text and play/pause icon: `primaryActionText` (white in Light, dark in Dark)
- Internal gap: 12

Reset button:

- Square/circle: 60–68
- Fill: `surfacePressed`
- Icon: `textPrimary`
- Radius: pill

Pressed state:

- Primary: slightly darken or reduce opacity
- Reset: keep `surfacePressed` and reduce opacity to 0.8

Do not use dramatic scale animations.

### Round status card

Structure:

```text
Round                  | Next
1 of 4                  | Short Break · 5 min
```

Suggested metrics:

- Width: full content width
- Height: ~80
- Radius: 18–20
- Fill: `surface`
- Internal padding: 16
- Middle vertical separator: `divider`
- Labels: caption/micro, `textSecondary`
- Values: body/bodyMedium, `textPrimary`

### Bottom spacing

End the Timer screen with the round status card and standard bottom content padding. Keep the warm canvas clear below the card, with no nature footer or reserved artwork space. The landscape in the reference image is no longer part of the app layout.

---

## 13. Settings Screen Layout

### Screen shell

- Background: `canvas`
- Scroll view with safe-area padding
- Horizontal padding: 20–24
- Content max width: ~520 on large devices
- Title aligned to the left

### Screen title

`Settings`

- Use `screenTitle`
- Top spacing should match the relaxed reference.
- Do not use a huge generic navigation header.

### Section label

Examples:

- TIMER DURATIONS
- BEHAVIOR
- NOTIFICATIONS
- GOALS
- APPEARANCE

Style:

- `sectionLabel`
- Uppercase
- `textSecondary`
- Small bottom gap before card: 8

### Settings card

- Fill: `surface`
- Radius: 16–18
- Clip row separators to card bounds
- Minimal/no external shadow

### Settings row

Default row height: 48–56 depending on subtitle content.

Left side:

- Title: 15–16, `textPrimary`
- Optional subtitle: 12–13, `textSecondary`

Right side may contain:

- Stepper
- Switch
- Value + chevron

The Timer Durations card ends with a `Reset round count` row. It shows `Reset` as its trailing value and opens a centered confirmation dialog. The dialog explains that the current timer and completed-focus total stay as they are, with clear Cancel and Reset round actions.

The Notifications card shows an `Enable notifications` row above Notification sound only while system notification permission is denied. Its subtitle reads `Notifications are off for this app`, with `Allow` beside the chevron. The row opens the app's system notification controls and disappears after permission is allowed. It also includes an `Alarm` switch between Notification sound and Vibration. Alarm controls sound for completions handled while the app is foregrounded and defaults to off. Disable it while Silent or None is selected. The Goals card includes a `Show goal badge` switch below Daily goal, with a short explanatory subtitle.

Horizontal padding: 16.

### Row separator

- 1 px/hairline
- `divider`
- Inset to align with row text rather than always spanning the entire card width if that visually matches the target platform.

---

## 13A. Statistics Screen Layout

Statistics follows the Settings screen shell: warm `canvas`, safe-area-aware vertical scrolling, 20–24 horizontal padding, a centered maximum width of about 520 dp, a `screenTitle`, and a compact back button returning to Timer. Reuse `SettingsSection` cards, `sectionLabel`, semantic colors, radii, and text styles. The timer remains the app's dominant visual experience.

The back control itself keeps the normal app visual language. Monetization is not represented as an in-screen component: after the user initiates Statistics → Timer navigation, an eligible already-loaded interstitial may appear before Timer becomes visible. There must be no ad placeholder, banner area, loading state, or monetization-specific spacing on Statistics. If no interstitial is ready, navigation returns to Timer immediately.

Use `typography.statisticsDisplay` for the large Today count. Chart dimensions and the 44 dp bar touch width belong in `metrics` in `src/theme/tokens.ts`; do not hard-code a chart size in the screen.

Screen order:

1. **Today:** a large completed-session number, `of N focus sessions`, a soft green goal progress bar capped visually at 100%, and known completed focus time. The count may exceed the goal in text.
2. **Last 7 Days:** seven locally dated bars for completed focus sessions, including zero days. Selecting a bar reveals that day's count and known focus time. Each bar must have a full spoken label and a practical touch target; allow horizontal scrolling on narrow screens.
3. **Weekly summary:** completed sessions, known completed focus time, and active days out of seven. An active day has at least one completed focus session.
4. **This Month:** the current local-calendar month as a Monday-first contribution grid, with a numbered box for every day, weekday headings, month/year, and completed focus-time/session/active-day totals. Base each day's color on its summed captured completed-focus duration. Use fixed time bands: zero (`ringTrack`), more than zero and less than 1 hour (`accentSoft`), 1 to less than 2 hours (`accentMuted`), 2 to less than 3 hours (`accent`), and 3 hours or more (`accentStrong`), comparing exact seconds at the hour boundaries. The same duration keeps the same color across months, regardless of session counts, other days' totals, configured focus duration, or daily-goal changes. Show a compact Less/More legend with five color swatches using `metrics.statisticsContributionSwatchSize` (12 dp) and `spacing.xs` gaps. Expose the complete time scale in the legend's screen-reader label. Future days use `surfaceSoft` and are identified as upcoming. Outline today with `accentStrong` and the selected day with `textPrimary`. Selecting a box reveals its date, recorded completed focus time, and session count; expose those values to screen readers too. Keep 44 dp day targets and allow horizontal scrolling on narrow phones or with larger text. Include migrated count-only sessions in session/active-day totals, but give them no estimated duration or color intensity. Show a gentle empty message when no focus time is recorded. Refresh with the other statistics on completion, foreground return, local-date changes, and history clearing.
5. **All Time:** completed sessions and known completed focus time in a compact card.
6. **Your Data:** `Clear statistics` opens a centered confirmation dialog. Explain that history and today's count are removed while the timer and settings remain.

Monthly day boxes use `metrics.statisticsContributionDaySize` (36 dp), centered inside separate 44 dp touch targets. Keep the calendar at its intrinsic width and center it within the card; scale both boxes and targets with accessibility text size. This keeps the boxes compact on large phones while preserving comfortable selection and horizontal scrolling on narrow screens.

Monthly and weekly summaries must share the exact presentation through `StatisticsDaySummary` and `StatisticsPeriodSummary` in `src/features/statistics/StatisticsSummary.tsx`. After the chart (and the monthly Less/More legend), show a centered `date · N sessions · focus time` caption using `caption`, `textSecondary`, and `spacing.md` top margin. Use the weekly date format: localized long weekday, short month, and numeric day. Follow it with a `borders.hairline` divider, `spacing.base` above and `spacing.md` below, then three equal centered columns ordered Sessions, Focus time, Active days. Values use `bodyMedium`/`textPrimary`; labels use `micro`/`textSecondary` with a `spacing.xs` top gap. The row has `spacing.base` vertical padding, and columns use `spacing.xs` horizontal padding. Show active days as `N of 7` for the weekly view and `N of D` for the monthly view, where D is the month's full length. Put monthly totals here rather than above the grid. Keep all three selected-day values visible for upcoming dates as well. Text may wrap naturally at narrow widths and larger accessibility sizes.

Use the existing `accentStrong`/`accentMuted` for bars, `accentSoft` for the goal track, and `ringTrack` for zero days. Keep charts flat and quiet: no gradients, confetti, streak pressure, or leaderboard styling. Text values remain available independently of bar height and color. Show a gentle empty message before the first completion. A footnote explains that only completed focus sessions count and that data is stored on this device. When legacy daily counts were imported, explain that their durations were not saved.

Focus time is the sum of captured durations for completed focus sessions with known duration. Attribute each full session to its local completion date; do not imply that time was split across midnight. The daily goal uses the current setting, so do not retroactively label historical days as goal successes.

---

## 14. Stepper Component

Reference structure:

```text
25 min      [ − | + ]
```

Visual specifications:

- Current value is quiet secondary text.
- Stepper shell uses `controlFill` / soft white-neutral.
- Outer radius: 12
- Two equal visual segments
- Thin internal divider
- Plus/minus icon: `textPrimary`

Interaction:

- Each action must have at least a 44x44 hit target.
- Disabled controls use lower opacity and remain visually distinct.
- Provide haptic feedback only if tasteful and platform-supported.

Do not make plus/minus labels tiny just to imitate the screenshot exactly.

---

## 15. Switch Component

Use native `Switch` unless a custom switch is required for fidelity.

Target appearance:

- Active track: `accent`
- Inactive track: `controlInactive`
- Thumb: white

The reference switch is compact and rounded. Preserve native interaction behavior and accessibility.

Do not create a custom switch that loses screen-reader semantics merely for pixel matching.

---

## 16. Theme and Sound Value Rows

Structure:

```text
Theme                                Light  >
```

- Main title: `textPrimary`
- Current value: `textSecondary`
- Chevron: `textSecondary`
- Entire row is tappable

The Theme row opens a simple choice dialog with:

- Light
- Dark
- System

The default remains Light because the reference is Light.

The Notification sound row uses the same tappable value/chevron language. On Android 8.0+, it opens the system notification-tone picker directly so the user can choose the device's default tone, a custom tone, or None; display the selected sound name when available. On other platforms or when the system picker cannot open, use a compact Default/None choice dialog. Keep the row's subtitle and accessibility label in sync with the displayed selection.

---

## 17. Motion

Motion should be quiet and purposeful.

Recommended timings:

- Button pressed feedback: 80–120 ms
- Screen/control state transitions: 140–220 ms
- Progress-ring updates: visually smooth enough to avoid jarring jumps, but do not animate continuously at 60 FPS just for the countdown

Allowed motion:

- subtle opacity
- small scale on press (`~0.98`)
- ring progress interpolation

Avoid:

- bouncing
- spring-heavy motion
- confetti
- celebratory particle effects
- long page transitions

Respect reduced-motion preferences where possible.

---

## 18. Sound and Haptics Tone

The app should feel calm even when sessions complete.

Completion sound behavior:

- Background notifications use the device's notification tone when sound is enabled. Android users can select a custom tone from the Notification sound row. When Vibration is on, Android background completion gives one short pulse if notifications are allowed.
- The separate `Alarm` switch controls foreground sound and starts off. Foreground completion can still give haptic/vibration feedback when Vibration is on.
- The app should not add its own looping or harsh alarm sound.

Haptics:

- light/medium completion pulse
- optional subtle tap for stepper controls

If `Silent` is enabled, app-triggered sound and vibration must be suppressed. The Alarm and Vibration switches appear disabled while Silent is on; Alarm is also disabled when Notification sound is None. Turning Silent on clears those two stored switches, so turning it off does not re-enable them automatically.

---

## 19. Ad Placement Design Rules

Ads are monetization, not primary content.

The v1 monetization design permits **interstitial ads only**, and only on the user-initiated transition from **Statistics back to Timer**.

### Layout rules

- Do not place ads inside the Timer, Settings, or Statistics layouts.
- Do not reserve banner space.
- Do not add ad placeholders, ad cards, ad containers, loading skeletons, or empty monetization gaps.
- Do not move, shrink, or reflow app content based on ad availability.
- Do not implement banner, rewarded, rewarded-interstitial, app-open, native, or other ad-format UI.
- The Timer, Settings, and Statistics screens must look the same whether an interstitial is eligible or not.

### Transition behavior

- Entering Statistics does not show an ad.
- Timer → Statistics does not show an ad.
- Settings navigation does not show an ad.
- Timer start, pause, resume, reset, or completion does not show an ad.
- When the user returns from Statistics to Timer, an already-loaded eligible interstitial may appear full-screen.
- Show at most one interstitial for that return event.
- If the interstitial is not ready or fails, return to Timer immediately; do not display a custom waiting screen or loading spinner.
- Repeated Back taps must not produce stacked or repeated interstitials.
- The active timer continues accurately while the full-screen ad is visible.

### Visual treatment

Use the ad SDK's native full-screen presentation. Do not skin the interstitial, wrap it in app-branded chrome, or create custom ad-like surfaces. The app UI should simply transition from Statistics to the system/SDK-owned interstitial when shown, then continue to Timer after dismissal.

The monetization flow must remain visually subordinate to the core focus experience.

---

## 20. Responsive Rules

### Width

Base visual target: approximately 390–430 dp wide phone.

For smaller devices:

- Horizontal padding may reduce from 24 to 20.
- Timer ring may shrink down to approximately 250 dp.
- Primary action stays at least 56 dp high.
- Timer digits may scale slightly but should remain the dominant text.

For larger phones/tablets:

- Do not expand all UI indefinitely.
- Use a centered max-width column.
- Timer ring max size approximately 330–350 dp.
- Settings max content width approximately 520 dp.

### Height

If height is constrained:

1. Reduce large vertical spacers.
2. Slightly reduce ring diameter.
3. Keep action controls accessible.

Never hide Start/Pause because of decorative artwork.

---

## 21. Accessibility Rules

Visual fidelity must not override basic accessibility.

- Minimum touch area: ~44x44.
- Keep normal body text at 15–16 whenever practical.
- Do not rely only on green/gray to convey running/paused states; button text/icon must change too.
- Ensure sufficient contrast for text.
- Preserve screen-reader labels for icon-only controls.
- Avoid clipping at increased font sizes.
- Decorative images/icons should be hidden from accessibility unless they convey unique information.

Timer announcement example:

- Visual: `24:37`
- Accessibility label: `24 minutes 37 seconds remaining in focus session`

---

## 22. Design Tokens — Consolidated Example

Selected tokens from the current `src/theme/tokens.ts` implementation. The full file also defines semantic colors, typography, font families, borders, and shadows.

```ts
export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  display: 64,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const metrics = {
  screenPadding: 24,
  compactScreenPadding: 20,
  controlMinHeight: 44,
  settingsRowMinHeight: 52,
  settingsSectionGap: 24,
  cardHorizontalPadding: 16,
  primaryButtonHeight: 68,
  resetButtonSize: 66,
  timerRingStroke: 13,
  timerRingMarkerDiameter: 20,
  timerRingMarkerBorderWidth: 3,
  timerRingMinDiameter: 250,
  timerRingMaxDiameter: 330,
  timerRingCompactBreakpoint: 265,
  timerRingCompactFontSize: 55,
  timerLeafSize: 27,
  timerContentGap: 20,
  timerSwipeIndicatorHeight: 14,
  timerSwipeDotSize: 4,
  timerSwipeActiveDotWidth: 12,
  contentMaxWidth: 430,
  settingsMaxWidth: 520,
  statisticsBarTouchWidth: 44,
  statisticsBarColumnHeight: 156,
  statisticsChartHeight: 104,
  statisticsBarMaxHeight: 96,
  statisticsBarMinHeight: 8,
  statisticsBarMaxWidth: 30,
  statisticsBarMinWidth: 8,
  statisticsContributionDaySize: 36,
  statisticsContributionSwatchSize: 12,
} as const;
```

Keep these examples synchronized with the shared theme layer when tokens change.

---

## 23. Component Visual States

### Primary timer button

Idle:

- Accent fill
- `primaryActionText` text/icon
- Label `Start`

Running:

- Accent fill
- `primaryActionText` pause icon
- Label `Pause`

Paused:

- Accent fill
- `primaryActionText` play icon
- Label `Resume`

Disabled, if ever needed:

- Muted fill
- Reduced contrast
- Do not use for normal timer state transitions

### Reset button

Default:

- `surfacePressed` fill
- `textPrimary` icon

Pressed:

- Same fill with opacity reduced to 0.8

### Stepper

Default:

- Soft neutral control background
- Dark glyphs

Boundary disabled:

- Glyph opacity reduced
- Action disabled semantically

### Switch

On:

- Green track
- White thumb

Off:

- Neutral gray track
- White thumb

---

## 24. Content Guidelines

Use concise, calm copy.

Preferred:

- `Focus Session`
- `Short Break`
- `Long Break`
- `Start`
- `Pause`
- `Resume`
- `Round 1 of 4`
- `Next`
- `Today’s Goal` with a checkmark (only after reaching the goal, when enabled)
- `Reset round count` / `Reset round`
- `Alarm`
- `Show goal badge`
- `Statistics`
- `Last 7 Days`
- `Clear statistics`
- `Focus today. A calmer tomorrow.`

Avoid:

- guilt-oriented copy
- productivity pressure
- excessive exclamation marks
- gaming language
- streak anxiety

The app should encourage focus without shaming the user.

---

## 25. Visual QA Checklist

Before accepting a UI implementation, compare it against the reference and verify:

- Warm off-white background rather than generic white.
- Header proportions match the reference's airy top section.
- Timer ring is the largest visual element.
- Timer digits are large, lightweight, and centered.
- Green is muted/sage, not saturated.
- Primary button is wide and pill-shaped.
- Reset button is a soft neutral circle.
- Status card is white with subtle internal division.
- Settings cards are rounded and grouped.
- Settings section labels are small uppercase captions.
- Row separators are subtle.
- Switches and steppers are compact but accessible.
- Botanical leaf marks remain understated, and the canvas below the status card is clear.
- The optional goal badge stays secondary to the timer.
- Extra Settings rows and the confirmation/choice dialogs use the same card, spacing, and text tokens.
- Statistics cards and bars use the same quiet palette and remain readable at 320 dp and with larger text.
- Test the Android system sound picker and the in-app fallback labels on their respective platforms.
- No UI element visually fights the timer for attention.
- No banner/ad placeholder appears in any screen layout; the only permitted monetization surface is the full-screen Statistics → Timer interstitial, which causes no app-layout shift and never blocks navigation while waiting to load.

---

## 26. Design Decision Priority

When a conflict arises, use this priority order:

1. Correct timer behavior
2. Accessibility and touch usability
3. Clear information hierarchy
4. Match the reference's overall visual language
5. Pixel-level decorative fidelity

This prevents brittle UI decisions made solely to imitate a single mockup.

---

## 27. Future Expansion Rules

If the product grows later, extend the system rather than inventing new visual styles.

Future screens should reuse:

- existing screen padding
- card surfaces
- section labels
- typography scale
- green accent
- rounded controls
- subtle dividers
- calm motion

Potential future features such as tasks or more detailed focus history should feel like the same product, not a separate design language.

Do not add new colors, radii, or text styles unless existing tokens are genuinely insufficient.
