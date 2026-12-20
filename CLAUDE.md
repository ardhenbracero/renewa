# Renewa

Local-only subscription tracker for iOS (App Store target). Users add the subscriptions they pay for, see what renews soon, view a calendar and spending insights, and optionally split a subscription's cost with family members. There is no backend, no accounts, no sign-in, no analytics, and no network calls of its own (the only exception is StoreKit talking to Apple for the optional Pro purchase). All data stays on the device.

## Stack

- Expo (managed workflow), React Native, TypeScript, expo-router (file-based routing)
- Data: `expo-sqlite` using the **synchronous API** (`getAllSync`, `runSync`, `execSync`). Not Drizzle, not async.
- Small settings (profile name, onboarded flag, theme preference): `@react-native-async-storage/async-storage`
- Animation: `react-native-reanimated`. Graphics: `react-native-svg`, `expo-linear-gradient`
- Icons: `@expo/vector-icons` (Ionicons) for UI icons, brand logos from the generated `constants/service-catalog.ts` (see Icons)
- Developed in VS Code (no Xcode), tested on a physical iPhone through **Expo Go**. The phone has no console access, so debug by rendering values on screen temporarily.

## Commands

```bash
npx expo start --go --clear   # dev server for Expo Go (--go is needed since expo-dev-client is installed)
npx expo start --clear        # dev server for the development build (real StoreKit)
npx expo install <package>    # always use this for Expo/native packages, not npm install
npx tsc --noEmit              # type check
```

Check `package.json` for lint or test scripts before assuming they exist.

## Project layout

Paths reflect the layout at the time of writing. Confirm aliases in `tsconfig.json` (`@/` points to `src/`; `@db/` points to the database folder).

```
src/
  app/                         expo-router screens
    _layout.tsx                providers + Stack.Protected (onboarding vs main app), reminder sync on launch/foreground
    index.tsx                  Vault (home)
    timeline.tsx               month calendar + upcoming renewals
    insights.tsx               category donut, priciest, 6-month outlook, billing cycles
    add-subscription.tsx       formSheet, create/edit (edit mode via ?id=)
    subscription-details.tsx   details, Renew button, Family Sharing (?id=)
    onboarding.tsx             welcome + name steps
    settings.tsx               profile card, appearance (Light / Dark / Auto), notifications
  components/                  shared components (screen-header.tsx = shared page title)
    subscription-details/  onboarding/  timeline/  insights/  settings/
  constants/                   palette.ts, theme.ts, currencies.ts, categories.ts,
                               service-catalog.ts (generated), payment-methods.ts
  context/                     profile-context.tsx, theme-context.tsx
  hooks/                       use-subscriptions, use-members, use-theme, use-themed-styles
  utils/                       date.ts, format.ts, split.ts, insights.ts, initials.ts, notifications.ts
db/  (alias @db/, at the project root, not in src/)
                               database.ts, schema.ts, subscriptions.ts, members.ts, dateLogic.ts
```

Routing: `_layout.tsx` wraps everything in `ThemeProvider > ProfileProvider`. `Stack.Protected guard={!onboarded}` shows only `onboarding`; `guard={onboarded}` shows the rest. Tapping a subscription goes to `/subscription-details?id=`; the pencil icon goes to `/add-subscription?id=`. The bottom tab bar (Vault / Timeline / Insights / Settings) uses `router.replace`. The `active` prop accepts "vault" | "timeline" | "insights" | "settings".

## Conventions

- Existing files mix kebab-case (`service-icon.tsx`, `use-subscriptions.ts`) and PascalCase (`InitialsAvatar.tsx`, `DetailsCard.tsx`). Follow the folder you are in; use kebab-case for new files.
- Use `ThemedText` and `ThemedView` for text and containers. Use the app's existing fonts. **Never add fonts from Figma screenshots**; copy only layout and colors from designs.
- Screens stay mounted in the stack, so reload data with `useFocusEffect(useCallback(() => refresh(), [refresh]))`.
- Hooks must run before any early return in a component.
- Validate in the form, not by crashing: `handleSave` already checks name, amount, and date.
- Top-level page titles (Vault greeting, Timeline, Insights, Settings) use `<ScreenHeader title subtitle />` from `components/screen-header.tsx` so size, weight and spacing match. Page side margin is 20px.
- Show the file path for every change you propose, and keep edits minimal. Do not remove or rewrite working logic that was not part of the request.

## Theming

Light and dark mode use tokens from `constants/palette.ts`, read through `useTheme()` and `useThemedStyles()`. `useTheme()` merges the old `Colors` object with the palette, so old keys like `theme.text` and `themeColor="onAccent"` still work.
The migration is complete: every screen and component uses tokens. Hex that remains is intentional (see "Leave alone" below, plus `shadowColor: "#000"`, chart/brand colors in `utils/insights.ts` and `InitialsAvatar`, the green Renew success fill, and the light circle behind brand logos in `service-icon.tsx`).

Component pattern:

```tsx
const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({ card: { backgroundColor: c.surface } });

export function Thing() {
  const styles = useThemedStyles(makeStyles); // first line in the component
  const theme = useTheme(); // only for colors used in JSX (icons, placeholders)
}
```

Keep `makeStyles` at the bottom of the file, outside the component.

Hex-to-token mapping when converting a file:

| Hardcoded                             | Token                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `#FFFFFF` card or sheet background    | `c.surface`                                                                                                     |
| text/icon on an accent fill           | `c.onAccent`                                                                                                    |
| `#111827`                             | `c.text`                                                                                                        |
| `#374151` `#4B5563` `#6B7280`         | `c.textSecondary`                                                                                               |
| `#9CA3AF` `#D1D5DB`                   | `c.textTertiary`                                                                                                |
| `#F3F4F6` (inputs, tracks, chips)     | `c.surfaceMuted`                                                                                                |
| `#E5E7EB`                             | `c.border`                                                                                                      |
| `#F3F1EC`                             | `c.surfaceWarm`                                                                                                 |
| brand color as a fill                 | `c.accent`                                                                                                      |
| brand color as text, icon or outline  | `c.accentText`                                                                                                  |
| `#EDE9FE`                             | `c.accentSoft`                                                                                                  |
| amber `#FEF3C7` `#FDE68A` `#B45309`   | `c.amberSoft` `c.amberBorder` `c.amberText`                                                                     |
| red `#FEE2E2` `#FECACA` `#DC2626`     | `c.redSoft` `c.redBorder` `c.redText`                                                                           |
| green `#ECFDF5` `#A7F3D0` `#047857`   | `c.greenSoft` `c.greenBorder` `c.greenText`                                                                     |
| `rgba(0,0,0,0.4)` backdrops           | `c.overlay`                                                                                                     |
| card shadows                          | `c.shadowOpacity`, `c.cardBorder`, `c.cardElevation` (shadows are off in dark; cards get a thin border instead) |

Leave alone: brand badge colors and the gradient cards (they use `BRAND_GRADIENT` / `ON_BRAND`, below).

Also convert: `themeVariant="dark"` on date pickers becomes `themeVariant={scheme}` (from `useAppTheme()`); add `keyboardAppearance={scheme}` on text inputs; placeholder colors use `theme.textTertiary`.

**New code must use tokens, not hex.** Any file still using a static `StyleSheet.create` with hex will stay light in dark mode.

Brand colors: lime accent `#9EE770` (same in light and dark), light background `#FAF9F6`. The lime is light, so text on it is dark: `c.onAccent` and `ON_BRAND` are dark green `#163300` (`onBrand(opacity)` for faded text), never white. Green text and outlines on a surface use `c.accentText` (`#3F7D1C` light, `#9EE770` dark), because lime text on white is unreadable.

The gradient (Vault total, Details hero, Priciest, Selected day, Pro, plan button, onboarding hero, launch animation) comes from `BRAND_GRADIENT` in `constants/palette.ts` (`#C5F59E` → `#9EE770` → `#7ACC4A`). Text on it uses `ON_BRAND` / `onBrand(opacity)`; chips on it use `rgba(255,255,255,0.45)`. Change the brand in `palette.ts`, not per file. The `green*` tokens (Paid chips, "Active"/"Local only" badges, positive trends) are the brand greens too, and the Amount card's trial and auto-pay pills all use the accent pill style. Still violet: the first Insights chart color and one `AVATAR_COLORS` entry (both category colors, kept on purpose).

## Data model

`subscriptions` (camelCase columns): name, amount, currency, billingCycle (`weekly | biweekly | monthly | yearly | custom`; `biweekly` = every 14 days, added in 1.4, shown as "2 Weeks" in the picker and "Every 2 weeks" on Details), customIntervalDays, category, notes, isTrial, trialConvertsAt, autoPay, startDate, nextRenewalDate, status, iconSlug, paymentMethod (`debit | credit | cash`, null on rows created before it was added; shown as "Not set"; labels/icons in `constants/payment-methods.ts`), createdAt, billingDay (1.4: day of month monthly/yearly plans land on, clamped to short months; null on older rows, which fall back to the stored date's day and get it filled on their next Renew or edit).

Trials (1.4): the form saves `trialConvertsAt` = the next renewal date when "Free trial" is on. Use `isTrialActive(sub)` / `isTrialRenewal(sub, date)` from `dateLogic.ts`, never `sub.isTrial` alone: a trial whose end date has passed is a paid plan. Renew on a trial clears `isTrial`.

`members` (snake_case columns): id, subscription_id, name, is_manager, paid, created_at. `members.ts` converts rows to the `Member` type with `toMember`.

`member_photos` (1.2): name_key (PRIMARY KEY), file, updated_at. Photos are matched **by name**, not by member row: `photoKey(name)` (trimmed, single spaces, lowercase) in `db/memberPhotos.ts`, so "Ana" on Netflix and Spotify share one photo. `file` is only a file name inside `documents/member-photos/` (the documents path changes between updates; build the URI with `memberPhotoUri`). All file and picker logic is in `utils/member-photos.ts` (`expo-image-picker`, square crop, copied into the app folder). `cleanupUnusedMemberPhotos()` deletes photos whose name no longer has any member; it runs after removing a member and on launch (covers deleted subscriptions). Tap an avatar in Family Sharing to choose or remove a photo (ActionSheet); `InitialsAvatar` takes `photoUri` and falls back to initials. **Your own photo** (1.5) is separate: set in Settings > Personal Details, stored in `documents/profile-photo/` with the file name in AsyncStorage `profile:photo` (`""` = removed), logic in `utils/profile-photo.ts`, exposed by `useProfile()` (`photoUri`, `choosePhoto`, `removePhoto`). It shows on the profile card and on your manager ("You") row in every plan, which is no longer tappable. On first load an existing manager-row photo is copied over once.

`member_payments` (1.3, Payment History): subscription_id, name, name_key, cycle_month (`YYYY-MM`), cycle_date, paid, share_amount, currency, recorded_at; UNIQUE(subscription_id, name_key, cycle_month). Written only by `closeCycle` in `use-members.ts` (Renew uses the renewal date being paid; "Reset for next cycle" uses today), right before paid flags reset. A second save in the same month keeps `paid = MAX(...)` so Reset-then-Renew can't erase who paid. Matched by name like photos, so history survives removing a member; deleted with its subscription. Grouping lives in `utils/payment-history.ts`; the screen is `/payment-history` (links in Family Sharing and Settings). No backfill: history starts at the first Renew/Reset after 1.3.

Database rules:

- Tables are created in `initDatabase()` with `CREATE TABLE IF NOT EXISTS`. Add columns to existing tables with a migration function that checks `PRAGMA table_info` and then runs `ALTER TABLE` (see `migrateAddIconSlugColumn`). Never drop or recreate tables users already have data in.
- SQLite stores booleans as 0/1. Convert at the data-layer boundary.
- Deleting a subscription must also call `deleteMembersForSubscription(id)`, otherwise members are orphaned.

## Dates (easy to get wrong)

- Dates are stored as ISO `YYYY-MM-DD` strings. Use `parseIsoDate` / `toIsoDate` from `utils/date.ts`. Do not do `new Date("YYYY-MM-DD")` directly in UI code: it parses as UTC midnight and can shift a day.
- Compare dates at midnight. `getUpcomingRenewalDate` zeroes `today`'s time; keep it that way, or a subscription renewing today gets rolled a full cycle forward.
- **Two `daysUntil` functions exist.** `@/hooks/use-subscriptions` takes a `Date`; `@/utils/date` takes an ISO string. Check the import before calling.
- `getUpcomingRenewalDate(sub)` rolls a stale `nextRenewalDate` forward to the next future occurrence. `getNextRenewalAfter(sub)` is one cycle past that (used by Renew).
- `renewingSoon` in `useSubscriptions` is anything 7 days out **or overdue** (`<= 7`, including negatives).
- Every cycle is computed from the stored `nextRenewalDate` with `addBillingCycles(..., billingDay)` (via `cycleAt` in `dateLogic.ts`), so Jan 31 -> Feb 28 -> Mar 31.
- Add/Edit form: picking a billing frequency (or changing custom days) sets the next renewal date to one cycle from today and shows "1 week from today · tap to change"; picking a date manually ends that until the frequency changes again. Saving without touching the date keeps the stored `billingDay`.

## Money

- `toMonthlyAmount(sub)` converts to a monthly equivalent (weekly x 4.345, biweekly x 4.345 / 2, yearly / 12). Vault total, Insights donut, and "priciest" all use it.
- Totals add amounts across currencies **without conversion**. A known limitation.
- `constants/currencies.ts` is a curated list (29): 10 worldwide starters, then East, Southeast and South Asia, then the Middle East (OFW countries). **PHP must stay first** (default via `CURRENCIES[0]`). Subscriptions store only the code. Symbols and names come from `Intl` (same data as `formatCurrency`); currencies without a short symbol show their code (AED, CHF).
- Family splits are computed at render time from the live price (`utils/split.ts`), never stored. Math is in cents; leftover cents go to the manager. The first member added also creates the manager's own row (name from onboarding, "You" if skipped), already marked paid. **Renew resets everyone except the manager to unpaid.**

## Icons

- Brand logos come from `constants/service-catalog.ts`, a **generated** list of ~65 subscription services (id, name, category, brand color, logo). Do not edit it by hand: change `SERVICES` in `scripts/build-service-catalog.js` and re-run it (instructions at the top of the script). The app does not import `simple-icons` at runtime; the script copies only the logo shapes it needs (simple-icons and Iconify "logos", both CC0).
- Three logo kinds: `glyph` (one-color path drawn white on the brand color), `svg` (full-color logo on a white tile, for brands simple-icons dropped such as Microsoft, Adobe, OpenAI), and `text` (lettered tile for brands with no free logo, e.g. Disney+ "D+", Canva "C"). No free icon library has Disney+, Canva, Prime Video, Hulu or Xbox; their owners have them removed.
- A subscription's `iconSlug` is a catalog `id` (lowercase, never rename a shipped id; `getService` also accepts old aliases like `openai`), or `custom:#RRGGBB` for a custom service (initials on the chosen color), or null.
- Always render subscription icons with `ServiceIcon` (`components/service-icon.tsx`). Use `ServiceLogo` only when you already hold a catalog entry (pickers). `serviceColor(name, iconSlug)` gives the color for calendar dots and legends.
- Quick pick shows `QUICK_PICK_IDS` in `QuickPickSection.tsx`; "See all" opens `ServicePickerModal` (search, catalog grouped by category, and "Custom service": name + color). Catalog categories must be names from `constants/categories.ts`.
- `colorForName` and `AVATAR_COLORS` are exported from `InitialsAvatar.tsx`; `InitialsAvatar` takes an optional `color`.
- UI icons: Ionicons. Type icon names as `ComponentProps<typeof Ionicons>["name"]`.

## React Native gotchas learned here

- Never nest a `View` inside a `Text`: it breaks layout and overlaps text. Make them siblings.
- `borderRadius`, `borderWidth`, and `padding` on a `Text` are unreliable. Build pills as a `View` (box styling) containing a `Text` (font styling).
- `fontWeight` must be a string (`"600"`), not a number.
- Date picker: use `display="default"` on iOS (the `spinner` and `inline` styles rendered badly). `onChange` logs a deprecation warning in v9+; it still works.
- Wrap screens with a text input in `KeyboardAvoidingView` (`behavior="padding"` on iOS) and set `keyboardShouldPersistTaps="handled"` on scroll views. **Exception: `formSheet` screens** (e.g. `add-subscription`). `KeyboardAvoidingView` mis-measures inside a native sheet and the content renders blank. Make a `ScrollView` the root and use `automaticallyAdjustKeyboardInsets` instead.
- In `_layout.tsx`, `Stack.Screen` and `Stack.Protected` must be **direct children** of the one `<Stack>`. expo-router silently ignores any other child (a nested `<Stack>` once caused every screen option and both onboarding guards to be skipped).
- `FadeUp` / `FadeUpGroup` (`components/fade-up.tsx`): wrap a **column of sections**, never a whole screen container (it collapses layout and kills the stagger). Wrap an entire row as one child, not its pieces. List rows beyond the first few should use `delay={0}`.
- A function called in a component body (instead of inside a handler) causes "Too many re-renders". Check for `onPress={fn()}` and stray setters during render.
- Expo Go limits: native modules not bundled in Expo Go will fail and need an EAS dev build. Face ID is unsupported in Expo Go on iOS (and is out of scope for this app).
- No `localStorage`/`sessionStorage`; use AsyncStorage or SQLite.

## Product decisions (do not reverse without asking)

- No accounts, sign-in, or sign-up. First launch shows a two-step onboarding (welcome, then optional first name). No app lock.
- No cloud sync, backend, analytics, or trackers. Privacy copy says "on-device only". Do not claim "encrypted"; the app does not do its own encryption.
- Family Sharing only tracks who owes what. The app never moves money, so avoid words like "payment request" in the UI.
- Insights "6-Month Outlook" shows **scheduled** charges per month, not history. No payment history is stored.
- Free trial and auto-pay are independent toggles. The Amount card shows one combined pill: "Trial - auto renew" (trial + auto-pay), "Free Trial" (trial, no auto-pay), or "Auto-Pay active".
- Settings has a profile card, not an account screen. There is no email, Renewa ID, or security section, because there are no accounts. The badge reads "Local only", and "Personal Details" opens a sheet to edit the first name (`updateName` in `profile-context.tsx`).
- Appearance options are labeled Light / Dark / Auto in the UI. "Auto" is stored as `"system"`.
- Notifications are **local reminders only** (`expo-notifications`, no server, no push). All at 9:00 AM: the day before each renewal; 7 days before for plans longer than a week (1.4, not weekly or custom <= 7 days; own toggle `settings:weekReminders`, on by default, greyed out when reminders are off); and on the last day of the month if any Family Sharing member on an active plan is unpaid (1.4, one combined reminder, covered by the main switch). Trials get "trial ends tomorrow / in a week" wording only for the renewal where the trial ends. On by default; iOS asks permission the first time there is something to schedule. Main toggle in Settings (`settings:reminders` in AsyncStorage). No per-subscription or time-of-day settings (by decision).
- **Renewa Pro** (one-time ₱199, non-consumable) is built except the App Store connection. Free plan: up to `FREE_SUBSCRIPTION_LIMIT` (5) active subscriptions; Family Sharing (adding members) needs Pro. Nobody loses data: users above the limit keep and edit everything, existing members stay; only adding is gated (`usePro().canAddSubscription()`, `isPro`). Settings shows `PlanCard` + `FamilyPromoCard`; the paywall is the `/pro` modal (`?reason=limit|family`), with the Apple-required Restore Purchases. `PRO_ENABLED` in `constants/pro.ts` turns all of it off (everything unlocked, no Pro UI). 1.0.0 shipped with it `false` (tag `v1.0.0`); it is `true` from 1.1.
- Purchases live only in `utils/purchases.ts`, using StoreKit via `expo-iap` (not RevenueCat: it sends purchase data off-device). Product `renewa.pro.lifetime` (non-consumable). `expo-iap` is `require`d lazily and **never in Expo Go** (no native module there, it would crash): in Expo Go, Unlock/Restore are simulated with an Alert. Real purchases need the EAS `development` build or TestFlight, with a sandbox Apple account. `pro-context.tsx` caches the unlock in AsyncStorage `pro:unlocked`, silently checks `hasProEntitlement()` on launch (reinstall, new phone, Ask to Buy approval), and exposes `price` (Apple's localized price, `PRO_PRICE_LABEL` until it loads); show `price`, never the constant. A user cancel shows nothing; store errors show an Alert. The privacy page (`docs/privacy.html`) has a "Renewa Pro purchases" section; keep it true.

## Notifications (how it works)

- All logic is in `utils/notifications.ts`. `syncReminders()` cancels and rebuilds every scheduled reminder from the database. It queues calls and skips the work when the computed plan is unchanged, so it is cheap to call often.
- It also refreshes the widget snapshot (`syncWidget()`), even when reminders are off.
- It is called from: `useSubscriptions` refresh, Save/Delete in `add-subscription.tsx`, Renew in `subscription-details.tsx`, and launch/foreground in `_layout.tsx`. **Any new code that changes subscription dates, status or price must call `syncReminders()`.**
- iOS holds at most 64 pending local notifications, so only the soonest 60 (of all kinds) are scheduled.
- `use-members.ts` calls `syncReminders()` after every member change (add, remove, paid toggle, closeCycle) so the month-end unpaid reminder always names the right people.
- iOS stores date triggers as countdowns, so `getAllScheduledNotificationsAsync` cannot tell you the fire time. Compute it from the plan instead when debugging.
- Each reminder carries `data.kind` (`day-before`, `week-before`, `unpaid-shares`) and, for renewals, `data.subscriptionId`. Tapping a reminder just opens the app for now.

## Widgets (1.5)

- Home Screen **medium** widget ("Renews soon": up to 3 renewals from today to the end of **this month only**; when none are left it says "All done for <Month>" with the next one) on the left, a month calendar with service-color dots on the right, today in lime) and a **Lock Screen rectangular** widget (next renewal; price hidden while locked via `privacySensitive`). Free, not Pro. Designs: "Renewa widget concepts" canvas.
- **Large** (same `RenewaWidget`, `.systemLarge`): total strip on the gradient (opens the Vault), bigger month calendar (opens Timeline), then up to 3 "Renews soon" rows with price and "N left in <Month>". Fills the large size; six-week months shrink the calendar rows.
- **Small "Monthly total"** widget (`MonthlyTotalWidget`): a mini Vault card on `BRAND_GRADIENT` ("MONTHLY", "N active" pill, total per month, yearly). Uses the snapshot's `totals` (same math as the Vault: `toMonthlyAmount`, x12, no currency conversion, PHP format). Taps open the Vault.
- **Medium "Payment history"** widget (`PaymentHistoryWidget`, `History.swift`): this year's Family Sharing grid like the Payment History screen (same `buildPaymentHistory`, most missed first), names only (no avatars: member photos aren't readable from the widget), 12 month dots per person under Jan..Dec labels with the same icons as `MonthCell`, current month label in green, a "N unpaid" / "All paid" pill for the current cycle (`getUnpaidSharedMembers`). Up to 4 people, or 3 + "+N more in Renewa". Names only, no amounts (names are `privacySensitive`). Opens `renewa://payment-history` (back button falls back to the Vault). Snapshot field `history` is optional so older snapshots still decode; member changes reach it through `syncReminders()` in `use-members.ts`.
- Native SwiftUI in `targets/widget/` (`Data.swift` model + timeline, `Views.swift` UI), linked by the `@bacons/apple-targets` config plugin at prebuild (EAS). Bundle ID `com.ardhen.renewa.widget`, iOS 17+. Edit the Swift files directly; never commit the generated `ios/` folder.
- Data: the widget can't read SQLite. `syncWidget()` in `utils/widget.ts` writes a JSON snapshot (renewals for this month + 2, amounts pre-formatted, `serviceColor`, initials) to App Group `group.com.ardhen.renewa`, key `widget:snapshot`, then reloads the widget. It runs inside `syncReminders()`, so the "call `syncReminders()` after changing subscriptions" rule covers it. Keep field names in sync with `Renewal` in `Data.swift`.
- The widget computes "today" itself with a midnight timeline for 7 days, so it stays right without opening the app. Taps: a row opens `renewa://subscription-details?id=`, elsewhere `renewa://timeline`. Details' back button falls back to the Vault when opened cold.
- Icons match `ServiceLogo`: round tile with the brand glyph, a color logo on white, letters, or initials. The widget can't draw SVG, so `node scripts/build-widget-logos.js` renders glyph/svg logos to `assets/widget-logos/<id>.png` (re-run after changing the catalog); `expo-target.config.js` adds every PNG to the widget as `logo_<id>`. `targets/widget/Assets.xcassets` is generated at prebuild (gitignored).
- Not in Expo Go (skipped there, like purchases): test with the EAS development build.

## Known issues and TODO

- Optional: open the subscription's Details when a reminder is tapped; store a payment record on Renew to turn the Insights outlook into real history; custom per-member split amounts; brand logos in the "See all" icon picker are hard to see in dark mode (planned redesign).

## Release checklist (App Store)

1. `app.json`: name ("Renewa"), splash colors and `userInterfaceStyle: "automatic"` are done. Bundle ID is `com.ardhen.renewa` (permanent, never change it) and `ITSAppUsesNonExemptEncryption: false` is set.
2. App icon and splash: done. `assets/images/icon.png` (1024, opaque, lime gradient with a `#163300` symbol), `icon-dark.png` (1024, lime `#9EE770` symbol on transparent), `icon-tinted.png` (1024, white symbol on transparent; iOS tints it), wired in `app.json` (`ios.icon` light/dark/tinted). The native splash is plain lime `#9EE770` with no image on purpose: it flows into `components/logo-intro.tsx`, the ~3s draw-on launch animation played from `_layout.tsx`. Only visible in a real build, not Expo Go. `favicon.png` is the icon at 48px. The `android-icon-*` files are still Expo template art (iOS-only app; replace them before any Android release).
3. Apple Developer account ($99/year).
4. `npx eas-cli login`, `eas build:configure`, then `eas build --platform ios` (preview profile first, production after).
5. `eas submit --platform ios`, then test through TestFlight on a real device.
6. App Store Connect: screenshots, description, keywords, age rating. Support and privacy pages live in `docs/` (GitHub Pages from `main` /docs): `https://ardhenbracero.github.io/renewa/support.html` and `/privacy.html`. Update them if a feature changes what data the app handles.
7. Review-rejection risks: placeholder text, broken links, crash on launch, features promised in copy but not built.
8. Before submitting, re-read all in-app copy and make sure every claim is true (for example "Timely Pings", "Local only", "Offline safe").

## Working with the developer

- Say which file each change goes in, and whether it is a new file or an edit.
- Explain the cause of a bug in a sentence or two before the fix.
- Figma prompts for design tools must stay under 2,000 characters and describe the existing app style (lime `#9EE770` accent with dark text on it, white cards with soft shadows, 20px radii) so output matches the app.
