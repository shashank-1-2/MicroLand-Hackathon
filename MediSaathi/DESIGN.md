# MediSaathi: UI design system (Android-first)

This document is the spec for the **new MediSaathi UI system**, written 2026-11-28. It replaces the visual design in §8.3–8.4 of the current `DESIGN.md` (teal on off-white). Architecture, data model, server, agent and native layers are unchanged.

The live reference, with every token, the brand book and interactive previews of all components, is the **MediSaathi design system** artifact: <https://claude.ai/artifact/76dYBGyyMJG4rZ3ByW5Dqf>. If this file and the artifact disagree, the artifact's `tokens.json` wins for values.

---

## 1. Goal and principles

**Goal:** the right medicine, taken at the right time, without help.

**Who it's for:** people in their 60s to 80s on budget Android phones (360–412dp wide; Xiaomi, Realme, Samsung, Vivo), with weaker eyesight, less steady hands and mixed English/Hindi reading. Caregivers use the same components on the web.

1. **One thing to do, and it is obvious.** Each screen has one filled action. On Today, that action is **Taken**.
2. **Never colour alone.** Every state is icon + word + colour.
3. **Big by default, bigger on request.** Body text is 18sp, every touch target is at least 56dp and primary actions are 64dp. Layouts must still work at Android's 200% font scale.
4. **Calm, not clinical.** Warm off-white backgrounds and plain words. Red appears only when something was actually missed.
5. **Nothing changes without consent.** The assistant proposes and the person approves. Destructive actions ask for confirmation.
6. **Works offline, rings when killed.** Reminders are local alarms, and the UI says what still works offline.

---

## 2. Colour

Two brand colours and four status colours sit on warm neutral backgrounds. Every value has a light and a dark version. Dark is a first-class theme, not an inversion: the app follows the Android system setting by default.

- **Neel** (`primary`, indigo) is for actions: filled buttons, the selected tab, switches and links.
- **Haldi** (`haldi`, turmeric) means **now**. It appears only on the due-dose band, the alarm screen and the Ask Saathi button. Use it as a fill only, with `on-haldi` text. Never use it for text or borders on `paper`.
- **Status:**
  - `taken` is a blue-teal, deliberately off the red–green axis.
  - `missed` is red.
  - `caution` covers late doses, low stock and moderate interactions.
  - `skipped` is neutral.
  - Each status has a `-soft` background and an `on-…-soft` text colour.
- **No Material You (dynamic colour).** A wallpaper-based palette would change what "Taken" looks like from phone to phone, and elderly users rely on it staying the same.

| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | `#fbf8f3` | `#14130f` | Window/page background |
| `surface` | `#ffffff` | `#1d1b17` | Cards, dose cards, list rows, text fields |
| `surface-2` | `#f3eee6` | `#27241f` | Navigation bar, chips at rest, pressed rows |
| `surface-3` | `#e9e2d6` | `#33302a` | Bottom sheets, dialogs, progress-ring track |
| `ink` | `#1d1b17` | `#f1ebe1` | All body and title text (≥12:1) |
| `ink-muted` | `#4d4840` | `#cfc7ba` | Secondary text (≥7:1). Never use anything lighter |
| `outline` | `#6f675c` | `#9a9285` | Borders of controls: fields, outlined buttons, segments, switches (≥3:1) |
| `outline-soft` | `#ddd5c8` | `#3d3932` | Card edges and list dividers. Decorative only |
| `primary` | `#2a44b0` | `#b9c5ff` | Neel: filled buttons, selection, links |
| `on-primary` | `#ffffff` | `#0e1a52` | Text on primary (≥7:1) |
| `primary-soft` | `#dfe4ff` | `#25336e` | Tonal buttons, selected segments, active nav pill |
| `on-primary-soft` | `#162a7a` | `#e1e6ff` | Text on primary-soft (≥7:1) |
| `haldi` | `#f2a81d` | `#ffc45c` | Haldi: due band, alarm screen, Ask Saathi button |
| `on-haldi` | `#231600` | `#231600` | Text on haldi (≥8:1) |
| `haldi-soft` | `#fff0d3` | `#3b2c0c` | Reminders banner background |
| `on-haldi-soft` | `#5a3b00` | `#ffdc9e` | Text on haldi-soft (≥7:1) |
| `taken` | `#00677d` | `#5fd4ec` | Taken: Taken button, progress ring, check icon |
| `on-taken` | `#ffffff` | `#00303a` | Text on a taken fill |
| `taken-soft` | `#d3eff5` | `#0f3943` | Taken dose card, Taken chip |
| `on-taken-soft` | `#004a5a` | `#b3ecf8` | Text on taken-soft (≥7:1) |
| `missed` | `#b3261e` | `#ffb4ab` | Missed, destructive actions, serious interaction |
| `on-missed` | `#ffffff` | `#5f0f0a` | Text on a missed fill |
| `missed-soft` | `#fde3df` | `#4a1813` | Missed dose card, error banner |
| `on-missed-soft` | `#7a1610` | `#ffdad5` | Text on missed-soft (≥7:1) |
| `caution` | `#8a5100` | `#ffb95c` | Late, low stock, moderate interaction |
| `caution-soft` | `#ffe7c2` | `#3d2a08` | Low-stock chip, moderate warning |
| `on-caution-soft` | `#5e3600` | `#ffdcae` | Text on caution-soft (≥7:1) |
| `skipped` | `#5b5f6b` | `#b9bdc9` | Skipped: neutral, a choice and not a failure |
| `scrim` | `rgba(20,19,15,.56)` | `rgba(0,0,0,.64)` | Behind sheets and dialogs |
| `focus` | `#1d1b17` | `#f1ebe1` | Focus ring: 3px solid with a 2px offset (≥12:1) |
| `pill-1`…`pill-6` | blue, orange, purple, mustard, pink, olive | lighter versions | Medicine colour dot. Decorative; the name is always shown beside it |

**Contrast (checked in both themes):**

- `ink` is ≥13:1 and `ink-muted` is ≥7:1 on every background.
- Status words on `paper` and `surface` are ≥6:1.
- White on `taken` and `missed` fills is ≥6.4:1.
- `outline` is ≥4.8:1, which clears the 3:1 needed for control edges.

---

## 3. Typography

| Style | Family | Size / line | Weight | Use |
|---|---|---|---|---|
| `display` | Baloo 2 | 44 / 52 (72 / 80 on the alarm screen) | 700 | Dose time on the alarm screen and the hero |
| `headline` | Baloo 2 | 32 / 40 | 700 | Greeting, medicine name on the alarm screen |
| `title-lg` | Noto Sans | 26 / 34 | 700 | App bar, sheet and dialog titles |
| `title` | Noto Sans | 22 / 30 | 700 | Medicine names |
| `body-lg` | Noto Sans | 20 / 30 | 400 | Instructions, assistant answers |
| `body` | Noto Sans | 18 / 28 | 400 | Default text. The reading minimum |
| `label-lg` | Noto Sans | 20 / 24 | 700 | Labels on 64dp buttons |
| `label` | Noto Sans | 16 / 22 | 600 | Chips, status words, nav labels. **The floor** |

- **Families:**
  - `--font-display`: `"Baloo 2", "Noto Sans Devanagari", system-ui, sans-serif`
  - `--font-sans`: `"Noto Sans", "Noto Sans Devanagari", system-ui, sans-serif`
- **Weights to bundle in the APK** (so text looks the same offline): Baloo 2 600/700, Noto Sans 400/600/700, Noto Sans Devanagari 400/600/700. Ship them as `woff2` in `client/public/fonts/`. The Google Fonts `@import` is for the artifact previews only.
- Respect the Android font scale (WebView `textZoom` follows the system setting). The in-app **Large text** switch adds 20% on top by setting the root font size to 120%.
- Times are always 12-hour with AM/PM. Numbers stay Latin in Hindi.

---

## 4. Spacing, shape, size, elevation

| Spacing | Value | Use |
|---|---|---|
| `space-1` | 4 | Gap between icon and text in chips |
| `space-2` | 8 | Gap between a label and its field, and between lines of a card |
| `space-3` | 12 | Gap between cards, buttons in a row, chips |
| `space-4` | 16 | Screen side margin, card padding |
| `space-5` | 24 | Between sections; sheet padding |
| `space-6` | 32 | Above group headings, empty states |
| `space-7` | 48 | Alarm screen separation |

| Radius | Value | Use |
|---|---|---|
| `radius-sm` | 8 | Chips, snackbar |
| `radius-md` | 16 | Buttons, fields, segments |
| `radius-lg` | 24 | Cards, dose cards, dialogs, FAB |
| `radius-xl` | 32 | Sheet top corners, alarm action panel |
| `radius-full` | 999 | Switches, nav pill |

| Size | Value | Use |
|---|---|---|
| `touch-min` | 56 | Every control (above Android's 48dp floor, to allow for tremor) |
| `touch-lg` | 64 | Taken, Approve, Save, dose-card buttons |
| `icon` / `icon-sm` | 28 / 22 | Icons beside text / in chips |
| `app-bar` | 72 | Top app bar |
| `nav-bar` | 88 | Bottom navigation bar |
| `fab` | 72 | Ask Saathi button |
| `content-max` | 600 | Content column on tablets and foldables |

- **Elevation** is tonal first: `surface`, then `surface-2`, then `surface-3`.
- **Shadows** only on floating things: `elev-1` (navigation bar, snackbar) and `elev-2` (FAB, sheet, dialog).
- **Borders:**
  - Controls have a 2dp `outline` border.
  - Cards have a 2dp `outline-soft` edge.
  - The due card and focused fields get a 3dp border.

---

## 5. Components

All components live in `components/bundle.js` as `window.MediSaathi.*` (React 18), styled by `components/bundle.css` with `ms-` classes. Types are in `components/index.d.ts`. When porting to the client, each one becomes a file in `client/src/components/`.

| Component | Replaces (current) | Key props | Rules |
|---|---|---|---|
| `Icon` | lucide-react | `name`, `size`, `label` | Own set of 27 line icons on a 24 grid with a 2.25 stroke. Always beside a word, `aria-hidden` |
| `Button` | `Button`, `BigButton` | `variant`: filled · taken · tonal · outlined · text · danger; `size`: md 56 · lg 64 · xl 80; `icon`, `loading`, `block` | One filled or taken button per screen. `taken` is only for marking a dose. `danger` only inside `ConfirmDialog` |
| `StatusChip` | status text in `DoseCard` | `status`: taken · missed · skipped · due · upcoming · late · low; `lang` | Icon + word + colour. Read-only |
| `PillDot` | `PillDot` | `color` 1–6 | Decorative; the name is always beside it |
| `DoseCard` | `DoseCard` | `name`, `time`, `strength`, `generic`, `food`, `color`, `status`, `onTaken`, `onSkip`, `onUndo` | First line: time + chip. Second: dot + name. Third: one muted meta line. Due cards get a haldi "Take now" band and a 3dp haldi border. Actions are Taken (3fr) and Skip (2fr), both 64dp. Undo shows for 5 min |
| `ProgressRing` | progress ring | `done`, `total`, `size` | Shows a count ("2/3 taken"), never a percentage. Fill `taken`, track `surface-3` |
| `TopAppBar` | screen titles | `title`, `onBack`, `action` | 72dp, at most one action. The app pads it with `safe-area-inset-top` |
| `NavigationBar` | patient tab bar | `tabs`, `value`, `onChange` | Five tabs: Today, Medicines, **Ask Saathi** (centre), History, Profile. Labels always visible, never cut (the Ask Saathi label may wrap to two lines). Active tab gets a `primary-soft` pill. Hidden while the keyboard is open |
| Ask Saathi tab | raised Assistant tab | — | Raised 64dp haldi circle with a mic in the middle of the `NavigationBar`, label "Ask Saathi" below it in line with the other labels; `primary` ring when active. (Changed 2026-11-28 at the lead's request: the Assistant stays in the tab bar instead of a floating `AssistantFab`.) |
| `MedicineRow` | Medicines list item | `name`, `schedule`, `stock`, `daysLeft`, `low`, `color` | 80dp. Low stock is `caution` and sorts first |
| `Switch` | `Toggle` | `label`, `description`, `checked`, `onText`, `offText` | 64×36 track. Writes On/Off in words. The whole row toggles |
| `SegmentedButton` | `Segmented` | `options`, `value`, `onChange` | 2–4 options of 56dp. The selected one shows a check. Wraps at large font sizes |
| `TextField` | `Field` | `label`, `hint`, `error`, `icon`, `trailing`, `inputMode` | Label always above (never a floating label). 64dp tall, 20sp text. The error says how to fix it |
| `Banner` | `OfflineBanner`, reminders-off banner | `tone`: reminders · offline · error · info; `actionLabel` | One at a time, most urgent first. The reminders tone opens Android settings |
| `Snackbar` | `Toaster` | `children`, `actionLabel`, `actionIcon` | Shown for 8 s and doesn't auto-hide while TalkBack is on. At most one action (usually Undo) |
| `InteractionWarning` | `SeverityBadge` + warning text | `severity`: major · moderate · minor; `pair`, `suffix` | Badge is icon + word ("Serious", "Moderate", "Minor"). The doctor/pharmacist suffix always renders |
| `BottomSheet` | `Sheet` | `title`, `actions`, `open`, `onClose` | `surface-3`, `radius-xl` top corners, drag handle, 56dp close button. Back gesture closes it |
| `ConfirmDialog` | inline confirms | `title`, `confirmLabel`, `cancelLabel`, `danger` | Stacked 64dp buttons. The cancel label says what staying means ("Keep it") |
| `AlarmScreen` | (new) | `time`, `name`, `instruction`, `onTaken`, `onSnooze`, `onSkip` | Full-screen reminder: see §7 |
| `TodayScreen` | reference only | — | Worked example of Today, composed from the parts above |

### Status vocabulary (fixed)

| State | Icon | English | Hindi | Colour |
|---|---|---|---|---|
| Taken | check | Taken | ले ली | `taken` |
| Missed | x | Missed | छूट गई | `missed` |
| Skipped | skip | Skipped | छोड़ी | `skipped` / `surface-2` |
| Due | bell | Due now / Take now | अभी लें | `haldi` |
| Upcoming | clock | Later | बाद में | `surface-2` |
| Late | alert | Late | देर हो रही | `caution` |
| Low stock | alert | Low stock | स्टॉक कम | `caution` |

---

## 6. Screen layouts

**Frame (patient):**

- Status bar inset.
- `TopAppBar` (72dp).
- Scrolling content: `max-width: content-max`, `space-4` side margins and about 112dp bottom padding.
- `NavigationBar` (88dp) with the raised Ask Saathi button in the middle.
- Gesture inset.

**Caregiver web:** keeps a top header with tab links, built from the same tokens, `Button`, `StatusChip`, `DoseCard` (read-only, no actions) and `Banner`.

| Screen | Composition |
|---|---|
| **Today** | Greeting in `headline` ("Good morning, Ramesh ji") + date + `ProgressRing` (104dp). Then `DoseCard`s grouped under Morning / Afternoon / Evening / Night headings, each with its icon (sunrise / sun / sunset / moon). The due dose sits near the top. A reminders `Banner` sits above the greeting when needed |
| **Medicines** | `MedicineRow` list with low stock first, plus an "Add medicine" filled button. The add form uses `TextField` (brand autocomplete with a mic as `trailing`), `SegmentedButton` for frequency and food, auto times, then an `InteractionWarning` sheet after saving |
| **Assistant** | Big mic, editable text field, example chips, a loading card. The proposal shows a `DoseCard`-style item per medicine with a **Why?** `BottomSheet` and `InteractionWarning`s, then Approve (filled, 64dp, fingerprint) and Reject (outlined). The emergency card has a `danger` "Call 108" button |
| **History** | Segmented tabs for Medicines taken and Health record; 7-day bars in `taken` / `missed` / `skipped`, each labelled with a word |
| **Profile** | Groups of `Switch` rows (Large text, Fingerprint lock, Reminders), meal times, language, caregiver invite code. Logout is an outlined button at the bottom |

---

## 7. Android specifics

- **Units:** 1 CSS px = 1dp in the WebView. Text sizes are sp-equivalent and follow the system font scale.
- **Edge-to-edge** (required from Android 15): draw behind the system bars. Use `env(safe-area-inset-top)` on the app bar and `env(safe-area-inset-bottom)` under the nav bar. Status-bar icons follow the theme.
- **Back:** the system back gesture closes sheets and dialogs first, then goes back a screen. Opt in to predictive back.
- **Alarm screen:**
  - Shown when a dose is due, as a full-screen intent on the `dose` channel, over the lock screen.
  - Top section: `haldi` background with the time in `display` (72sp) and the medicine name in `headline`.
  - Bottom panel: **I took it** (`taken`, 80dp), then **10 min later** (tonal) and **Skip** (outlined), each full width.
  - It rings and vibrates for up to 2 minutes, then the notification stays with Taken / 10 min later actions.
  - It works offline and with the app killed.
- **Notifications:** the large icon uses the medicine's `pill-*` colour. Text follows the user's language. Caregiver alerts stay on the separate `alerts` channel.
- **Phone-maker battery settings:** on Xiaomi (MIUI/HyperOS), Realme/Oppo (ColorOS) and Vivo, the reminders `Banner` walks the person through Autostart and "No restrictions" battery settings, one button per step.
- **Haptics:** a short confirm vibration on Taken and a long pattern for the alarm. No vibration on ordinary taps.
- **TalkBack:** each dose card reads as one sentence ("Glycomet 500, 8:30 AM, due now"). Icon-only buttons have `aria-label`s.
- **Biometrics:** use the system fingerprint sheet only. Never draw a custom one.
- **Motion:** 150ms for presses and switches, 400ms for the progress ring. No bounce or confetti. Honour "Remove animations" (`prefers-reduced-motion`).

---

## 8. Voice and content

- Address the person as *you*, with "ji" in greetings. Use sentence case. No exclamation marks and no emoji.
- Use plain words: Taken, Missed, Skip, Later, Low stock, Ask Saathi. Don't use "adherence", "OD/BD" or "PRN".
- Write medicines as the brand name as printed ("Telma 40"), then strength · generic · food in muted text.
- Every string has a Hindi version that fits the same space. Test with the longer Hindi labels.
- Never give dosing advice. Every interaction warning ends with "Please confirm with your doctor or pharmacist." / "कृपया अपने डॉक्टर या फार्मासिस्ट से पुष्टि करें।"

---

## 9. Implementing in the client

**Tokens:** replace the variables in `client/src/index.css` with the new names, keeping the current mechanism (CSS variables on `:root` / `.dark`, mapped to Tailwind v4 through `@theme inline`):

```css
:root {
  --paper:#fbf8f3; --surface:#ffffff; --surface-2:#f3eee6; --surface-3:#e9e2d6;
  --ink:#1d1b17; --ink-muted:#4d4840; --outline:#6f675c; --outline-soft:#ddd5c8;
  --primary:#2a44b0; --on-primary:#ffffff; --primary-soft:#dfe4ff; --on-primary-soft:#162a7a;
  --haldi:#f2a81d; --on-haldi:#231600; --haldi-soft:#fff0d3; --on-haldi-soft:#5a3b00;
  --taken:#00677d; --on-taken:#ffffff; --taken-soft:#d3eff5; --on-taken-soft:#004a5a;
  --missed:#b3261e; --on-missed:#ffffff; --missed-soft:#fde3df; --on-missed-soft:#7a1610;
  --caution:#8a5100; --caution-soft:#ffe7c2; --on-caution-soft:#5e3600;
  --skipped:#5b5f6b; --focus:#1d1b17;
  --font-display:"Baloo 2","Noto Sans Devanagari",system-ui,sans-serif;
  --font-sans:"Noto Sans","Noto Sans Devanagari",system-ui,sans-serif;
}
.dark { /* dark values from the table in §2 */ }

@theme inline {
  --color-paper: var(--paper);   --color-surface: var(--surface);
  --color-ink: var(--ink);       --color-ink-muted: var(--ink-muted);
  --color-primary: var(--primary); --color-haldi: var(--haldi);
  --color-taken: var(--taken);   --color-missed: var(--missed); --color-caution: var(--caution);
  /* …one line per token */
  --radius-md: 1rem; --radius-lg: 1.5rem; --radius-xl: 2rem;
}
```

**Old token to new token:**

| Current | New |
|---|---|
| `bg` | `paper` |
| `surface` / `surface-2` | `surface` / `surface-2` (+ `surface-3` for sheets) |
| `fg` / `muted` | `ink` / `ink-muted` |
| `border` | `outline` (controls), `outline-soft` (cards, dividers) |
| `primary` (teal) | `primary` (Neel indigo) |
| `success` | `taken` |
| `warning` | `caution` (status) / `haldi` (due now) |
| `danger` | `missed` |
| `focus` (blue) | `focus` (ink) |

**Root size:** keep `html { font-size: 112.5% }` (18px). Change Large text from 137.5% to 135% (≈ +20%) so 200% system scaling plus Large text still fits.

**Suggested order:**

1. Tokens and fonts.
2. `Button`, `Icon`, `StatusChip`.
3. `DoseCard` and Today.
4. `NavigationBar` with the raised Ask Saathi tab.
5. Forms (`TextField`, `SegmentedButton`, `Switch`).
6. Feedback and modals.
7. `AlarmScreen`. This needs native work: a full-screen intent activity or a Capacitor plugin, plus the `USE_FULL_SCREEN_INTENT` permission.

---

## 10. Review checklist (every screen)

- Checked in light, dark, Hindi, and at Android font scale 200%.
- Every control is at least 56dp, primary actions are 64dp, and there's only one filled button.
- No text under 16sp. Secondary text uses `ink-muted`, never anything lighter.
- Every state has an icon and a word.
- Destructive actions ask for confirmation. Approve and delete also ask for the fingerprint where the lock is on.
- The back gesture works, and nothing hides behind the system bars.

---

## 11. Open items

- **Logo and launcher icon:** not designed yet. For now, set "MediSaathi" in Baloo 2 700 in `ink`.
- **Font files:** not yet bundled in the APK.
- **Alarm screen:** needs native support (full-screen intent, lock-screen display, snooze scheduling).
- **Hindi previews:** Hindi versions of every component preview in the artifact.
- **High-contrast theme:** optional, as a third theme at 7:1 for every text pair.