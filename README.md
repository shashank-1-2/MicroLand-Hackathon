# 💊 MediSaathi — AI-Powered Medicine Companion for the Elderly

A full-stack hybrid mobile application that helps elderly patients take the right medicine at the right time, and keeps their family caregivers informed — even with no internet connection.

> **Built in 24 hours** for the **Microland Hackathon** (Hybrid Mobile App track).

**GitHub Repository:** [github.com/MediSaathi-main](https://github.com)
**Backend (Render):** Deployed via `render.yaml` — Docker on the Singapore region
**Firebase Project ID:** `YOUR_FIREBASE_PROJECT_ID`

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Design Decisions (ADR Log)](#-design-decisions-adr-log)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Environment Variables](#-environment-variables)
- [Running the Application](#-running-the-application)
- [Building the Android APK](#-building-the-android-apk)
- [Shared Package (`@ms/shared`)](#-shared-package-msshared)
- [Frontend Architecture](#-frontend-architecture)
- [Screen-by-Screen Reference](#-screen-by-screen-reference)
- [Native Layer (Capacitor)](#-native-layer-capacitor)
- [Agentic AI — The AI Assistant](#-agentic-ai--the-ai-assistant)
- [AI Safety Guards](#-ai-safety-guards)
- [Backend Architecture](#-backend-architecture)
- [API Reference](#-api-reference)
- [Firestore Data Model](#-firestore-data-model)
- [Firestore Security Rules](#-firestore-security-rules)
- [Background Jobs](#-background-jobs)
- [FCM Push Notifications](#-fcm-push-notifications)
- [Drug Data Pipeline](#-drug-data-pipeline)
- [Accessibility & Elderly-First UX](#-accessibility--elderly-first-ux)
- [Offline Behaviour](#-offline-behaviour)
- [Deployment](#-deployment)
- [Testing](#-testing)
- [Troubleshooting](#-troubleshooting)
- [Known Limitations & Next Steps](#-known-limitations--next-steps)
- [License & Attributions](#-license--attributions)

---

## 🔭 Overview

**MediSaathi** ("Medicine Companion" in Hindi) addresses a critical gap in elder care: medication non-adherence. When a patient forgets or skips a dose, there is often no safety net. MediSaathi provides three layers of protection:

1. **Patient (Android app):** large text, voice input, fingerprint unlock, dose reminders that fire even when the app is killed and the phone is offline.
2. **Caregiver (web dashboard):** a live view of their linked patient's today schedule, adherence history, missed-dose alerts and low-stock refill alerts — all updating in real time via Firestore listeners.
3. **AI Assistant:** the patient speaks or types a request like *"I take Telma 40 for BP and Glycomet 500 for diabetes, make a schedule"* and receives a structured **proposal** — a schedule, reminder count, drug-interaction warnings sourced from DDInter 2.0, and simple precautions. **Nothing is saved until the user taps Approve.** The LLM never decides medical facts; every interaction warning and schedule time comes from deterministic tools.

### What It Delivers Against the Challenge Brief

| PDF Requirement | How MediSaathi Delivers It |
|---|---|
| Hybrid architecture: native shell + WebView | Capacitor 8 wraps the React/Vite app in a native Android shell. The same code serves the web caregiver dashboard |
| Native profile | Profile screen: name, age, language (EN/HI), meal times, theme, caregivers |
| Native theme light/dark | Light / Dark / System toggle + large-text mode |
| Native biometric login | Fingerprint login using Android Keystore via `@capgo/capacitor-native-biometric` |
| Biometric caregiver lock | Edit/delete medicine and approve AI proposal require fingerprint |
| Native offline cache | Firestore offline persistence + device-scheduled reminders |
| Native push notifications | FCM pushes to caregivers on missed doses and low-stock refills |
| Web workflows, forms, search, dashboards | Medicine form, drug autocomplete, caregiver dashboard with charts |
| Agentic AI, bounded | Google Gemini tool-calling agent with 5 read-only tools + `submit_proposal` |
| Trust & control | "Why?" sheet per proposal item; server writes nothing until `approve` |
| Missed-dose alerts, refill reminders | Server 60s missed-dose job; client-written refill alerts, both pushed to caregiver |
| Flag drug conflicts as "ask doctor/pharmacist" | DDInter 2.0 lookup with fixed disclaimer wording |
| Voice input | `@capacitor-community/speech-recognition` on Android; Web Speech API on desktop |
| Backend + database | Node 20 / Express 5 API + Firebase Firestore |

---

## ✨ Key Features

| Category | Feature |
|---|---|
| **Offline-first reminders** | Local notifications scheduled on the device fire even with no network, app killed, or airplane mode on |
| **AI Propose → Approve flow** | The LLM proposes; the server writes nothing until the user taps Approve (with biometric confirmation) |
| **Drug interaction guard** | 302K+ interaction pairs from DDInter 2.0, looked up by generic name via a synonym map of 150+ Indian brands |
| **Emergency short-circuit** | Before any LLM call, regex patterns detect overdose / chest pain / breathing difficulty and return a "Call 108" card immediately |
| **Biometric login + app lock** | Password stored in the Android Keystore gated by fingerprint; app locks after 2 min in background |
| **FCM caregiver push** | Server sends a high-priority `alerts` channel notification to all the patient's linked caregivers on a missed dose |
| **Live caregiver dashboard** | Firestore `onSnapshot` listeners power a real-time view of patient adherence, alerts and next dose |
| **English + Hindi UI** | Full i18n across all screens, toasts, voice locale (`en-IN` / `hi-IN`), and AI agent responses |
| **Deterministic dose IDs** | `{medId}_{yyyyMMdd}_{HHmm}` — idempotent generation, stable notification IDs, easy missed-dose query |
| **Health record** | Patient keeps dated conditions, allergies, doctor visits, test results; caregiver sees it read-only |
| **Rolling 7-day window** | On every launch/resume, missing dose events are generated forward — the window stays full after days of no use |
| **Refill alerts** | Client decrements stock on each taken dose; writes a `refill_{medId}_{date}` alert when stock ≤ threshold; server pushes it to caregivers |
| **Shared monorepo package** | `@ms/shared` holds schedule builder, dose generator, zod schemas and constants — identical code runs on client and server |

---

## 🛠️ Tech Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Frontend** | React | 18.x | SPA for both patient (native) and caregiver (web) |
| **Build Tool** | Vite | 6.x | Dev server and production bundler; `VITE_*` env vars |
| **Styling** | Tailwind CSS v4 | 4.x | Dark/light themes via `.dark` class; `rem`-based for large-text mode |
| **State** | Zustand | 5.x | `session` and `ui` stores only; data comes from Firestore hooks |
| **Data / Auth** | Firebase JS SDK (modular) | 12.x | Firestore offline persistence + Firebase Auth |
| **Charts** | Recharts | — | 7-day adherence bar chart |
| **i18n** | i18next + react-i18next | — | English + Hindi dictionaries |
| **Icons** | lucide-react | — | Always paired with text labels |
| **QR code** | qrcode.react | — | Caregiver invite QR |
| **Offline search** | Fuse.js (client) | 7.x | Fuzzy match over bundled top-150 drug list when API is unreachable |
| **Date/time** | date-fns + date-fns-tz | — | IST throughout; `fromZonedTime` for UTC conversion |
| **Native shell** | Capacitor | 8.x | Android WebView wrapper; every native plugin below |
| **Local notifications** | @capacitor/local-notifications | 8.x | Exact alarms with Taken action button |
| **Push** | @capacitor/push-notifications | 8.x | FCM token registration |
| **Biometric** | @capgo/capacitor-native-biometric | 8.x | Keystore credentials; fingerprint / device PIN |
| **Voice** | @capacitor-community/speech-recognition | 7.x | Native `en-IN` / `hi-IN` recognition |
| **Network/App/Prefs** | @capacitor/network, @capacitor/app, @capacitor/preferences | 8.x | Connectivity, background detection, local settings |
| **Backend** | Node.js 20 + Express 5 | — | REST API; async errors propagate without wrappers |
| **LLM** | Google Gemini (via OpenAI-compatible endpoint) | — | `gemini-2.5-flash` primary, `gemini-3.5-flash` fallback |
| **Database** | Firebase Firestore (Spark plan) | — | Realtime listeners; offline persistence built in |
| **Admin SDK** | firebase-admin | 13.x | Server writes, FCM, ID token verification |
| **Validation** | zod | 3.x | Schema validation on client, server and in `@ms/shared` |
| **Drug data** | DDInter 2.0 | — | 302K+ interaction pairs; CC BY-NC-SA 4.0 |
| **Logging** | pino + pino-http | 9.x / 10.x | JSON logs; no PHI ever logged |
| **Security** | helmet, cors, express-rate-limit | — | Security headers, CORS allowlist, per-uid rate limits |
| **Testing** | Node's built-in `--test` runner | — | Server and shared package unit tests |
| **Backend hosting** | Render (Docker, free tier) | — | Singapore region; `render.yaml` blueprint |
| **Demo tunnel** | cloudflared | — | Exposes the laptop API to the phone over HTTPS |

---

## 🏗️ Architecture

```
┌──────────────────────────── Android phone (patient) ────────────────────────────┐
│  Capacitor 8 native shell                                                       │
│  ┌──────────────────────────────┐   Native plugins                              │
│  │  React app in WebView        │──► LocalNotifications (exact alarms, actions) │
│  │  (patient routes)            │──► NativeBiometric (Keystore)                 │
│  │  Firestore SDK + offline     │──► SpeechRecognition (en-IN / hi-IN)          │
│  │  cache (IndexedDB)           │──► PushNotifications (FCM token)              │
│  └──────────────┬───────────────┘──► Preferences, Network, App                  │
└─────────────────┼───────────────────────────────────────────────────────────────┘
                  │ realtime sync (when online)          HTTPS + Firebase ID token
                  ▼                                                │
        ┌────────────────────┐                                     ▼
        │  Firebase           │◄──────── Admin SDK ─────── ┌─────────────────────────┐
        │  • Auth             │                            │ Node 20 + Express API   │
        │  • Firestore        │                            │ (Render / Cloud Run)    │
        │  • Hosting (web)    │                            │ • /api/agent  ──► Gemini│
        │  • FCM              │◄──── send push ─────────── │ • /api/drugs, /interact │
        └─────────▲──────────┘                            │   (in-memory drug index)│
                  │ realtime                               │ • /api/caregiver        │
┌─────────────────┴────────────┐                           │ • /jobs/check-missed    │
│ Browser (caregiver)          │── HTTPS + ID token ──────►│                         │
│ Same React app, caregiver    │                           └─────────────────────────┘
│ routes, on Firebase Hosting  │
└──────────────────────────────┘
```

### Core Principles

| # | Principle | Detail |
|---|---|---|
| 1 | **Reminders work without the network** | Notifications are scheduled on-device. The server only adds extras: caregiver push and the missed-dose backstop |
| 2 | **Firestore is the source of truth** | The client reads and writes directly; security rules enforce access. The API exists only for things the client must not do: holding secrets, calling the LLM, linking caregivers, running scheduled jobs |
| 3 | **The LLM never decides medical facts** | Drug identity, interactions and schedules come from deterministic tools. The LLM orchestrates the tools and words the result |
| 4 | **Nothing changes without approval** | AI output is stored as a *proposal*; only the `approve` endpoint writes data to Firestore |

---

## 🧩 Design Decisions (ADR Log)

| # | Decision | Why | Rejected Alternatives |
|---|---|---|---|
| D1 | **JavaScript everywhere (ESM), no TypeScript** | Team requirement for 24-hour speed. zod + JSDoc cover validation and editor hints | TypeScript (setup cost) |
| D2 | **Capacitor 8 + React** | Native shell + WebView (PDF requirement). Web code reused 100% for the caregiver dashboard. Maintained plugins for every native feature | React Native (no WebView reuse); Flutter (Dart) |
| D3 | **One codebase, role-based routes** | Patient and caregiver share auth, hooks and components. Routes chosen by `role` | Two separate apps |
| D4 | **Firestore (Spark plan)** | Free. Realtime listeners power the live dashboard. Offline persistence is built in | Postgres/Supabase (offline sync must be built by hand; pauses after 7 idle days) |
| D5 | **Thin Node/Express API alongside Firestore** | Keeps the Gemini key off the client. Hosts the in-memory drug index. Links caregivers across accounts. Sends FCM. Runs the cron job | Firebase-only with key on client (security failure); Cloud Functions (requires Blaze plan) |
| D6 | **Express 5** | Async errors propagate to the error handler without wrapper functions | Fastify |
| D7 | **Google Gemini `gemini-2.5-flash`** (via OpenAI-compatible endpoint, using the `openai` npm package) | Free tier, low latency (~1.5–2.5 s per turn in profiling). Fallback to `gemini-3.5-flash` on rate errors | Groq (Llama IDs removed for free users 2026-08-16); OpenRouter (50 req/day) |
| D8 | **Agent output via `submit_proposal` with zod schema** | Forces structured output without provider-specific JSON mode | Free-text parsing |
| D9 | **DDInter 2.0 for interactions** | Free for non-commercial use, ~302K pairs | RxNav (shut down Jan 2024); DrugBank (licensed); LLM knowledge (hallucination risk) |
| D10 | **Curated brand→generic map (~150 Indian brands)** | DDInter only knows generics; Indian users say "Telma", not "telmisartan" | Full national database (no free API verified) |
| D11 | **Local notifications for every dose reminder** | Fire with no network, no server and the app killed | Server-scheduled FCM reminders (fail offline) |
| D12 | **`USE_EXACT_ALARM` permission** | Exact alarms on Android 13+ with no permission prompt at runtime | `SCHEDULE_EXACT_ALARM` (needs an explainer screen and runtime check; Play Store restricts `USE_EXACT_ALARM` to alarm/calendar apps) |
| D13 | **Deterministic dose event IDs** `{medId}_{yyyyMMdd}_{HHmm}` | Writes are idempotent. Easy "today" query. Missed-dose job is simple. Notification IDs derive from them | Computing doses on the fly (no record to mark taken or missed) |
| D14 | **`shared/` workspace package** | Client (offline manual add) and server (agent approval) generate identical doses via one implementation | Duplicated logic (drift bugs) |
| D15 | **Zustand for session/UI only; Firestore hooks for data** | Firestore listeners already cache and push updates | Redux, React Query |
| D16 | **Tailwind CSS v4** | Fast to style. Dark mode is one class on `<html>`. Large-text mode scales `rem` via root font size | Ionic (learning cost, heavier bundle) |
| D17 | **Biometric = app lock + login via Keystore** | Matches brief's "biometric login" and "caregiver lock". Credentials never leave secure hardware | Web biometric (impossible); custom PIN (weaker) |
| D18 | **Email/password auth** | Spark plan has no SMS OTP. Google sign-in in a WebView needs extra plugins | Phone OTP (Blaze only) |
| D19 | **Render (Docker) as the demo host** | HTTPS by default, free tier, no server state | Cloud Run (target production); a VM (manual setup) |
| D20 | **30-minute grace before "missed"** | Balances safety against nagging. One constant controls it | — |
| D21 | **Android only** | iOS push needs a paid Apple Developer account | — |
| D22 | **English + Hindi** | India market, elderly users, shows accessibility awareness | More languages (time constraint) |
| D23 | **Only medication data + goal text go to the LLM** | Data minimisation: no name, email or age leaves the backend | Sending the full profile |

---

## 📂 Project Structure

```
MediSaathi-main/
├─ README.md                          # This file
├─ PLAN.md                            # Full team implementation plan (ADRs, timeline)
├─ render.yaml                        # Render deployment blueprint (Docker, free tier)
├─ .gitignore
├─ .github/
│  └─ workflows/
│     └─ keepalive.yml                # Keeps Render free tier from spinning down
├─ presentation-docs/                 # Hackathon slide decks (PDF + HTML source)
│  └─ src/00-project-overview.html … 07-cross-questions.html
│
└─ MediSaathi/                        # ── Monorepo root (npm workspaces) ──
   ├─ package.json                    # workspaces: ["client", "server", "shared"]
   ├─ .dockerignore
   ├─ .editorconfig
   ├─ .prettierrc.json
   ├─ firebase.json                   # Firebase Hosting config (client/dist)
   ├─ firestore.rules                 # Firestore security rules
   ├─ firestore.indexes.json          # Composite indexes (deployed with Firebase CLI)
   │
   ├─ shared/                         # ── @ms/shared workspace ──
   │  ├─ package.json
   │  └─ src/
   │     ├─ constants.js              # Slots, grace minutes, severities, statuses, disclaimers
   │     ├─ schedule.js               # buildSchedule(med, mealTimes) → HH:mm[]
   │     ├─ doseEvents.js             # generateDoseEvents(med, { from, days, tz })
   │     ├─ ids.js                    # doseEventId(), notificationId() (djb2 hash)
   │     ├─ schemas.js                # zod: medicationSchema, proposalSchema, goalSchema, …
   │     ├─ time.js                   # IST helpers, localDateStr, localDayRange
   │     └─ index.js                  # Re-exports everything
   │
   ├─ client/                         # ── React / Capacitor Android ──
   │  ├─ package.json
   │  ├─ index.html
   │  ├─ vite.config.js               # @tailwindcss/vite, react plugin, @shared alias
   │  ├─ capacitor.config.json        # appId: com.medisaathi.app
   │  ├─ .env.example
   │  ├─ android/                     # Capacitor-generated (committed)
   │  │  └─ app/
   │  │     ├─ src/main/java/com/medisaathi/app/
   │  │     │  ├─ MainActivity.java
   │  │     │  └─ ReminderSettingsPlugin.java  # Custom plugin to open channel settings
   │  │     └─ src/main/res/          # Icons, splash screens
   │  └─ src/
   │     ├─ main.jsx                  # Bootstraps app, theme, i18n, native init
   │     ├─ index.css                 # Tailwind import, CSS theme tokens, .dark variant
   │     ├─ app/
   │     │  ├─ App.jsx                # Providers, ErrorBoundary, Toaster, router
   │     │  ├─ routes.jsx             # Patient + caregiver route trees, guards
   │     │  └─ guards.jsx             # RequireAuth, RequireRole, RequireUnlock
   │     ├─ lib/
   │     │  ├─ firebase.js            # App, Auth (native-aware persistence), Firestore (offline cache)
   │     │  ├─ api.js                 # fetch wrapper — ID token, timeout, error mapping
   │     │  ├─ platform.js            # isNative, platform name
   │     │  └─ time.js                # IST helpers, formatters
   │     ├─ hooks/
   │     │  ├─ useAuthUser.js
   │     │  ├─ useProfile.js
   │     │  ├─ useMedications.js
   │     │  ├─ useDoseEvents.js       # range queries (today, last 7 days)
   │     │  ├─ useAlerts.js
   │     │  └─ useOnline.js
   │     ├─ native/
   │     │  ├─ init.js                # Called once at startup on native
   │     │  ├─ notifications.js       # syncReminders, markDose, openReminderSettings
   │     │  ├─ biometric.js           # verifyIdentity, setCredentials, getCredentials
   │     │  ├─ voice.js               # listen(locale) — native + Web Speech fallback
   │     │  ├─ push.js                # FCM registration, channel creation, tap handler
   │     │  └─ prefs.js               # @capacitor/preferences wrapper
   │     ├─ store/
   │     │  ├─ session.js             # user, profile, role, unlocked, lastBackgroundAt
   │     │  └─ ui.js                  # theme, largeText, language, online, toasts
   │     ├─ components/               # Button, BigButton, Card, Sheet, Toggle, Field,
   │     │                            # MedPill, SeverityBadge, OfflineBanner, Spinner, Tabs
   │     ├─ features/
   │     │  ├─ auth/                  # Login, Signup, Unlock
   │     │  ├─ onboarding/            # Language, Consent, Permissions, ExactAlarm explainer
   │     │  ├─ today/                 # TodayScreen, DoseCard, NextDoseBanner, ProgressRing
   │     │  ├─ meds/                  # MedList, MedForm, DrugAutocomplete
   │     │  ├─ assistant/             # AssistantScreen, MicButton, ProposalCard, WhySheet
   │     │  ├─ history/               # HistoryScreen, AdherenceChart, HealthRecord
   │     │  ├─ profile/               # ProfileScreen, CaregiverInvite
   │     │  └─ caregiver/             # Dashboard, PatientCard, PatientDetail, AlertList
   │     └─ i18n/
   │        ├─ index.js               # useT() hook, {name} placeholder support
   │        ├─ en.json
   │        └─ hi.json
   │
   └─ server/                         # ── Node 20 / Express 5 API ──
      ├─ package.json
      ├─ Dockerfile                   # Node 20 Alpine; non-root user; copies data/
      ├─ .env.example
      ├─ src/
      │  ├─ index.js                  # Boot: env → firebase → drug index → app.listen
      │  ├─ app.js                    # Express factory (testable, no listen)
      │  ├─ config/env.js             # zod-validated env; fail fast
      │  ├─ lib/
      │  │  ├─ firebase.js            # Admin SDK init
      │  │  ├─ llm.js                 # Gemini via openai package (chat function)
      │  │  ├─ logger.js              # pino instance
      │  │  └─ errors.js              # AppError(code, status, message)
      │  ├─ middleware/
      │  │  ├─ auth.js                # requireAuth (ID token verify), requireRole, profile cache
      │  │  ├─ validate.js            # zod safeParse → 400 on failure
      │  │  ├─ rateLimits.js
      │  │  ├─ errorHandler.js        # Maps AppError to JSON; 500 for unknown
      │  │  └─ jobsAuth.js            # timing-safe X-Jobs-Secret check
      │  ├─ routes/
      │  │  ├─ health.js              # GET /health
      │  │  ├─ drugs.js               # GET /api/drugs/search
      │  │  ├─ interactions.js        # POST /api/interactions/check
      │  │  ├─ agent.js               # POST /api/agent/propose, approve, reject
      │  │  ├─ caregiver.js           # POST/GET/DELETE /api/caregiver/*
      │  │  └─ jobs.js                # POST /jobs/check-missed
      │  ├─ services/
      │  │  ├─ drugIndex.js           # In-memory Fuse index + pair Map; load(), search(), resolve()
      │  │  ├─ interactions.js        # checkInteractions(generics[]) — in-memory, O(n²)
      │  │  ├─ doseEvents.js          # createForMedication(uid, med, tz)
      │  │  ├─ alerts.js              # createOnce(uid, alertId, data) — idempotent via .create()
      │  │  ├─ fcm.js                 # sendToUsers(uids, { title, body, data })
      │  │  ├─ invites.js             # createInvite, linkWithCode, unlink
      │  │  └─ users.js               # Profile helpers
      │  ├─ agent/
      │  │  ├─ runAgent.js            # 6-step tool-calling loop, 25 s timeout, fallback model
      │  │  ├─ tools.js               # search_drug, get_current_medications, get_today_doses,
      │  │  │                         # check_interactions, build_schedule (all read-only)
      │  │  ├─ toolDefs.js            # OpenAI-format tool definitions sent to the LLM
      │  │  ├─ prompt.js              # System prompt (locale + mealTimes)
      │  │  ├─ guards.js              # applyGuards: resolve medicines, rebuild schedule,
      │  │  │                         # ground-truth interactions, filter forbidden wording
      │  │  └─ emergency.js           # isEmergency(text) + emergencyResponse(locale)
      │  └─ jobs/
      │     ├─ checkMissed.js         # Mark past-grace pending doseEvents as missed + push
      │     └─ checkRefills.js        # Relay client-written refill alerts as FCM pushes
      ├─ data/
      │  ├─ brands.json               # Curated Indian brand → generic map (~150 brands)
      │  ├─ synonyms.json             # Generic synonyms (paracetamol → acetaminophen …)
      │  └─ ddinter_pairs.json        # Filtered DDInter 2.0 interaction pairs
      ├─ scripts/
      │  ├─ seed-demo.js              # Seeds demo accounts (Ramesh + Priya caregiver)
      │  ├─ deploy-rules.js           # Deploys firestore.rules via Admin SDK
      │  └─ deploy-indexes.js         # Deploys firestore.indexes.json
      └─ test/
         ├─ app.test.js
         ├─ auth.test.js
         ├─ checkMissed.test.js
         ├─ drugs.test.js
         ├─ jobs.test.js
         ├─ push.test.js
         └─ runJobs.test.js
```

---

## 📋 Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| **Node.js** | >= 20.x | Required for all three packages |
| **npm** | >= 10.x | Bundled with Node 20 |
| **Java** | 17 (JDK) | Required for Android builds only |
| **Android Studio** | Hedgehog+ | Needed to run the Android emulator or connect a device |
| **Firebase account** | — | Free Spark plan is sufficient. You need to create a project manually |
| **Google Gemini API Key** | — | Free at [aistudio.google.com](https://aistudio.google.com). Used for the AI assistant. The app works without it (assistant disabled). |
| **cloudflared** | Any | For the demo tunnel (phone → laptop API over HTTPS). Optional for web-only testing. |
| **Git** | Any | To clone the repository |

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repo-url>
cd MediSaathi-main/MediSaathi
```

### 2. Install All Packages (monorepo)

```bash
npm install          # installs client + server + shared workspaces
```

### 3. Create a Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Create project** (name it anything, e.g. `medi-saathi-dev`).
2. Enable **Authentication** → Email/Password provider.
3. Enable **Firestore** → Start in **production mode** (you will deploy the rules next).
4. Enable **Cloud Messaging** (FCM) under Project Settings → Cloud Messaging.
5. Register a **Web App** to get the `firebaseConfig` object (used in `client/.env`).
6. Register an **Android App** with package name `com.medisaathi.app`, download `google-services.json` and place it at `client/android/app/google-services.json`.
7. Go to **Project Settings → Service Accounts** → **Generate new private key** → save as `server/service-account.json` (gitignored).

### 4. Configure Environment Variables

See the [Environment Variables](#-environment-variables) section.

### 5. Deploy Firestore Rules and Indexes

```bash
cd server
npm run rules:deploy
npm run indexes:deploy
```

### 6. Seed Demo Accounts

```bash
cd server
npm run seed:demo
```

> This creates two demo accounts in Firebase Auth and Firestore:
> - **Patient:** `demo-patient@medisaathi.app` / `Demo@1234`
> - **Caregiver:** `demo-caregiver@medisaathi.app` / `Demo@1234`
> They are pre-linked so the demo caregiver dashboard shows Ramesh's data immediately.

### 7. Start the Backend

```bash
cd server
npm run dev          # node --watch, reads server/.env
```

> Server starts on `http://localhost:8080` by default.

### 8. Start the Frontend

Open a **new terminal**:

```bash
cd client
npm run dev          # Vite dev server on http://localhost:5173
```

Open `http://localhost:5173` in a browser.

---

## 🔑 Environment Variables

### Backend — `server/.env`

```env
# Server port
PORT=8080

# Firebase service account (path or inline JSON)
FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json

# Google Gemini (via OpenAI-compatible endpoint)
GEMINI_API_KEY=AIzaSy...your-key-here
GEMINI_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash
GEMINI_REASONING=low

# CORS allowlist (comma-separated)
CORS_ORIGINS=http://localhost:5173,https://localhost,capacitor://localhost,http://localhost

# Shared secret for /jobs/* endpoints (minimum 16 chars)
JOBS_SECRET=change-me-in-production-use-a-long-random-string

# Missed-dose checker configuration
MISSED_GRACE_MINUTES=30
MISSED_CHECK_INTERVAL_SEC=60

# Set to true to log the full agent tool trace (never in production — logs medication names)
LOG_AGENT_DEBUG=false
```

> **On Render:** `GEMINI_API_KEY` and `JOBS_SECRET` are set as secrets in the dashboard (not in `render.yaml`). `service-account.json` is uploaded as a **secret file** and mounted at `/etc/secrets/service-account.json`.

### Frontend — `client/.env`

```env
# Firebase web config (all public — these are safe to commit for the demo)
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=YOUR_FIREBASE_PROJECT_ID.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_FIREBASE_PROJECT_ID.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef

# API base URL — laptop for web dev; cloudflared https URL for the phone build
VITE_API_BASE_URL=http://localhost:8080
```

> For the Android APK build, switch `VITE_API_BASE_URL` to your cloudflared HTTPS URL:
> ```env
> VITE_API_BASE_URL=https://your-tunnel.trycloudflare.com
> ```

---

## ▶️ Running the Application

**Terminal 1 — Backend:**
```bash
cd MediSaathi/server
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd MediSaathi/client
npm run dev
```

**Demo URLs:**
- Web (caregiver): `http://localhost:5173`
- API health check: `http://localhost:8080/health`

**Demo credentials (after seeding):**

| Role | Email | Password |
|---|---|---|
| Patient (Ramesh) | `demo-patient@medisaathi.app` | `Demo@1234` |
| Caregiver (Priya) | `demo-caregiver@medisaathi.app` | `Demo@1234` |

---

## 📱 Building the Android APK

### 1. Set up the phone build environment

```bash
# In client/.env.android.local (or update client/.env)
VITE_API_BASE_URL=https://your-tunnel.trycloudflare.com
```

### 2. Build the web assets and sync to Android

```bash
cd MediSaathi/client
npm run android:sync          # = vite build --mode android && cap sync android
```

### 3. Run on a connected device

```bash
npx cap run android           # opens Android Studio; click Run ▶
```

Or using `adb` and USB reverse proxy (no tunnel needed):
```bash
adb reverse tcp:8080 tcp:8080
# Then set VITE_API_BASE_URL=http://localhost:8080 and rebuild
```

### 4. Build a release APK

```bash
npm run android:release       # vite build --mode release && cap sync && gradlew assembleRelease
```

The signed APK is at `android/app/build/outputs/apk/release/app-release.apk`.

> **Note:** `google-services.json` must be present at `client/android/app/google-services.json` before building. It is gitignored.

---

## 📦 Shared Package (`@ms/shared`)

Pure functions with no Firebase imports — identical code runs on the client (offline) and the server (agent approval).

### Constants (`src/constants.js`)

```js
DEFAULT_MEAL_TIMES  = { wake: '07:00', breakfast: '08:00', lunch: '13:00', dinner: '20:00', bed: '22:00' }
MEAL_OFFSET_MIN     = { before: -30, after: 15, any: 0 }   // minutes relative to meal anchor
DOSE_STATUS         = ['pending', 'taken', 'skipped', 'missed']
SEVERITY            = ['major', 'moderate', 'minor', 'unknown']
FREQUENCIES         = ['once', 'twice', 'thrice', 'bedtime', 'custom']
FORMS               = ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler', 'other']
MED_COLORS          = ['blue', 'green', 'orange', 'purple', 'pink', 'teal']
MISSED_GRACE_MINUTES = 30
DOSE_WINDOW_DAYS    = 7
MAX_SCHEDULED_NOTIFICATIONS = 400   // stay under Android's ~500 alarm cap
TZ_DEFAULT          = 'Asia/Kolkata'
UNDO_WINDOW_MINUTES = 5
```

### `buildSchedule(med, mealTimes)` → `string[]`

Converts frequency + meal relation + user meal times into sorted `HH:mm` strings.

| `frequency` | Base anchors | Offset applied |
|---|---|---|
| `once` | breakfast (or dinner if `preferredSlot = 'night'`) | `mealRelation` offset |
| `twice` | breakfast, dinner | `mealRelation` offset |
| `thrice` | breakfast, lunch, dinner | `mealRelation` offset |
| `bedtime` | bed | none |
| `custom` | `times[]` as given by user | none |

### `generateDoseEvents(med, { from, days, tz })` → `DoseEvent[]`

- Iterates days in `[from, from + days)` × times in `med.times`.
- Skips days outside `startDate`/`endDate` and times already in the past.
- Converts local time (IST) to UTC via `date-fns-tz`.
- Each event: `{ id, medId, scheduledAt: Date (UTC), status: 'pending', source: null }`.

### ID Generation (`src/ids.js`)

```js
doseEventId(medId, yyyyMMdd, HHmm)  // → "abc123_20261205_0830"
notificationId(str)                  // → positive 31-bit integer (djb2 hash & 0x7fffffff)
```

Notification IDs must be 32-bit integers for Android. Follow-up notifications use `notificationId(doseEventId + ':f')`.

### Zod Schemas (`src/schemas.js`)

| Schema | Key fields |
|---|---|
| `medicationSchema` | brandName, generics[], strength, form (enum), dosePerIntake, frequency, mealRelation, times[], startDate, endDate, stockCount, refillThreshold, color (enum), notes, active |
| `goalSchema` | goal (3–500 chars), locale ('en' \| 'hi') |
| `proposalSchema` | kind ('schedule' \| 'answer'), summary, medications[], reminders, warnings[], precautions[], reasons[], answer? |
| `healthRecordSchema` | type (condition/allergy/visit/test/note), title, date, details |
| `profileFieldsSchema` | name, age, role |

---

## 🎨 Frontend Architecture

### Theme & Styling

- **Tailwind v4** with a custom variant: `@custom-variant dark (&:where(.dark, .dark *))`.
- CSS variables on `:root` and `.dark`: `--bg`, `--surface`, `--text`, `--muted`, `--primary` (`#0F766E` teal), `--danger`, `--warning`, `--success`.
- **Large-text mode:** sets root font to 22 px; all sizes are in `rem`, so everything scales.
- Status bar colour updated via `@capacitor/status-bar` on theme toggle.

### State Management

| Store | Contents |
|---|---|
| `store/session.js` | `{ user, profile, role, unlocked, lastBackgroundAt }` + `setUser`, `setProfile`, `lock()`, `unlock()` |
| `store/ui.js` | `{ theme: 'system'\|'light'\|'dark', largeText, language, online, toasts[] }` |

Theme, large-text and language are persisted through `native/prefs.js` (Preferences plugin on native, `localStorage` on web).

### Data Hooks

All hooks wrap `onSnapshot` and return `{ data, loading, error, fromCache }`.

- `fromCache` comes from `snapshot.metadata.fromCache` and powers the "showing saved data" offline hint.
- `useDoseEvents(uid, { from, to })` queries `where scheduledAt >= from, < to, orderBy scheduledAt`.
- Caregiver screens call the same hooks with the **patient's** uid. Security rules allow this.

### Firebase Client Setup (`lib/firebase.js`)

```js
// Native: IndexedDB persistence avoids popup/redirect resolver issues in WebView
export const auth = isNative
  ? initializeAuth(app, { persistence: indexedDBLocalPersistence })
  : getAuth(app);

// Offline persistence with multi-tab support
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
```

Writes made offline are queued and sync automatically on reconnection. Taken/Skip writes use the local snapshot for instant UI updates — the write promise is not awaited.

### Routing (`app/routes.jsx`)

```
/login, /signup                          (public)
/onboarding/*                            (signed in, first run: language → consent → permissions)
/unlock                                  (native, biometric lock screen)

Patient (RequireAuth + RequireRole('patient') + RequireUnlock):
  /p/today          Today screen (home)
  /p/meds           Medicine list
  /p/meds/new       Add medicine form
  /p/meds/:medId    Edit medicine (behind caregiver lock)
  /p/assistant      AI Assistant
  /p/history        7-day adherence + health record
  /p/profile        Profile, settings, caregivers

Caregiver (RequireAuth + RequireRole('caregiver')):
  /c/dashboard      All linked patients
  /c/patients/:uid  Patient detail (today / meds / history / alerts)
  /c/link           Enter invite code
  /c/profile
```

---

## 📱 Screen-by-Screen Reference

### Onboarding (native, first run)

1. **Language** — English / हिंदी with large buttons. Saved to Preferences and `users.language`.
2. **Consent** — plain-language summary of what is stored and why; AI-is-not-medical-advice statement; DPDP-style checkboxes (required).
3. **Permissions** — each explained before the system prompt: notifications → exact alarms → microphone (on first mic tap).
4. **Meal times** — pre-filled defaults, editable. These anchor every schedule.

### Login / Signup

- Email + password. Signup also asks for name, age and role (defaults to `patient` on native, `caregiver` on web).
- After the first native login: **"Use fingerprint next time?"** → Yes → `setCredentials` → fingerprint button appears on the Login screen from then on.

### Unlock (native)

- Full-screen: app logo, **"Unlock with fingerprint"** big button (auto-triggers on mount), fallback "Use password" text button.
- Triggered after 2 minutes in the background (detected by `App.addListener('appStateChange')`).

### Today (patient home)

- Header: date, greeting, progress ring (taken ÷ due so far), offline badge.
- **NextDoseBanner:** next pending dose with countdown.
- **Timeline** grouped into Morning / Afternoon / Evening / Night. Each `DoseCard` shows:
  - Colour dot, brand name (large), strength + generic (small), meal relation, time, status.
  - For pending or overdue: **Taken** (56 px primary) and **Skip** (asks reason: felt unwell / out of stock / other).
  - For taken: ✓ with taken time and an **Undo** button (5-minute window).
- Taken action: batched write — `status: 'taken', takenAt: serverTimestamp(), source: 'tap'` + `increment(-dosePerIntake)` on stock. Cancels the follow-up notification. Runs refill check.
- Empty state: "No medicines yet. Tap the mic and tell me what you take."

### Medicines (MedList + MedForm)

- List: colour dot, brand, schedule summary ("8:30 AM, 8:15 PM · after food"), stock with days left, low-stock chip.
- **MedForm:**
  - `DrugAutocomplete`: debounced 250 ms → `GET /api/drugs/search`. Falls back to Fuse.js over bundled top-150 list offline. Auto-fills generics, strength, form, meal relation.
  - Frequency segmented buttons: Once / Twice / Thrice / Bedtime / Custom.
  - Dose per intake (stepper), stock count, refill threshold (default 5), start date, end date, pill colour (6 swatches), notes.
  - Times are auto-filled by `buildSchedule` and editable.
- On save: write medication → `generateDoseEvents` for 7 days → batched `setDoc` of dose events (all offline-safe).
- After save: `POST /api/interactions/check` with all active generics. If severity ≥ moderate, show a warning sheet and write an `interaction` alert.
- Edit and delete go through the **caregiver lock** (biometric confirmation).

### AI Assistant

- Large mic button (pulsing while listening). Text input always editable — transcript lands in the box for correction.
- Suggestion chips: "Make a schedule", "What do I take tonight?", "Check if my medicines are safe together".
- Send → `POST /api/agent/propose` → loading card ("Checking your medicines… 3 steps").
- **ProposalCard** renders by `kind`:
  - `schedule`: summary, medication table, schedule table, reminder count, warnings (colour-coded by severity, each with its DDInter source), precautions.
  - `answer`: answer text + any warnings.
  - Each item has a **"Why?"** button → `WhySheet` with the tool-backed reason.
- **Approve & set reminders** (primary, requires biometric if lock is on) → `POST /api/agent/proposals/:id/approve`.
- On success: toast ("3 medicines added, 42 reminders set") → navigate to Today.
- **Emergency response:** full-width red card with `tel:108` button — returned instantly, no LLM call.

### History

Two tabs:
- **Medicines taken:** Recharts bar chart (taken / missed / skipped per day, 7 days), adherence %, missed dose list (filter chips), **Past medicines** (soft-deleted, `active: false`).
- **Health record:** newest-first timeline of `healthRecords` (condition / allergy / doctor visit / test / note). Filter chips by type. Allergies and ongoing conditions shown as chips at the top. Add / Edit / Delete (biometric confirmation on delete). Caregiver sees this read-only on Patient Detail.

### Profile

- Name, age, language (English / हिंदी), meal times, theme (System / Light / Dark), large text, biometric lock toggle.
- **Make sure reminders ring** (native only): opens `dose` channel notification settings.
- **Invite caregiver**: `POST /api/caregiver/invite` → 6-digit code + QR, valid 10 minutes.
- **Logout**: clears notifications, removes FCM token.

### Caregiver Dashboard (web)

- PatientCards (live): name, adherence today ("3 of 4 taken"), next dose, unread alert badge, low-stock chip.
- Filter: All / Needs attention. Search by name. Browser tab title shows unread count.
- **Patient detail tabs:** Today (read-only), Medicines, History, Health Record, Alerts (Acknowledge button).
- **Link patient**: 6-digit code entry → `POST /api/caregiver/link` → success + redirect.

---

## 📡 Native Layer (Capacitor)

### App Identity

```json
// capacitor.config.json
{
  "appId": "com.medisaathi.app",
  "appName": "MediSaathi",
  "webDir": "dist",
  "android": { "allowMixedContent": false },
  "plugins": {
    "LocalNotifications": { "smallIcon": "ic_stat_pill", "iconColor": "#0F766E" },
    "PushNotifications": { "presentationOptions": ["alert", "sound"] }
  }
}
```

The Android WebView origin is `https://localhost` (Capacitor default). This must be in the server's CORS allowlist.

### Local Notifications (`native/notifications.js`)

#### Channels

| Channel ID | Importance | Purpose |
|---|---|---|
| `dose` | 5 (Urgent) | Dose reminders (Taken action button) |
| `followup` | 4 (High) | "Did you take it?" follow-up at +30 min |
| `alerts` | 5 (Urgent) | FCM caregiver alerts |

#### `syncReminders(uid)` — idempotent

Runs on launch, resume and when the doseEvents snapshot changes (debounced 2 s):
1. Load pending doseEvents for now → +7 days from the Firestore cache.
2. Build up to 400 notifications (two per dose: reminder + follow-up).
3. `getPending()` → diff → cancel old IDs → schedule missing ones.

Each reminder: `{ id: notificationId(ev.id), title: "Time for Telma 40", body: "1 tablet · after food", channelId: 'dose', actionTypeId: 'DOSE', extra: { doseEventId, uid, medId } }`.

#### Notification Actions

| `actionId` | Behaviour |
|---|---|
| `taken` | `markDose(..., 'taken', 'notification')` |
| `snooze` | Schedules a one-off at now + 10 min |
| `tap` (body tapped) | Opens `/p/today` and scrolls to the dose |

#### Rolling Window Top-up

On every launch, for each active medication, `generateDoseEvents(from: today, days: 7)` runs and `setDoc(..., { merge: true })` writes only the missing IDs (deterministic IDs are idempotent).

#### Refill Check

After each taken dose: if `stockCount - dosePerIntake <= refillThreshold`, schedule a local notification and `setDoc` the alert `refill_{medId}_{yyyyMMdd}` (one per day, deduplicated by ID). The server job (`checkRefills`) relays this as an FCM push to caregivers.

### Biometric (`native/biometric.js`)

Wraps `@capgo/capacitor-native-biometric`:

| Scenario | Flow |
|---|---|
| **Enable** | `verifyIdentity` → `setCredentials({ username: email, password, server: 'medisaathi' })` → save `biometricEnabled=true` in Preferences |
| **App lock (unlock)** | `verifyIdentity({ reason: 'Unlock MediSaathi' })` → `session.unlock()` |
| **Biometric login** | `verifyIdentity` → `getCredentials({ server })` → `signInWithEmailAndPassword` |
| **Caregiver lock** | `verifyIdentity` guards med edit/delete, AI approve, reminder settings change |
| **Disable / Logout** | `deleteCredentials` on disable; logout keeps the saved credentials (so the fingerprint button appears next time) |

> **Demo note:** passwords are stored in the hardware Keystore gated by biometrics — simple and secure for a hackathon. Production would use a revocable refresh token.

### Voice (`native/voice.js`)

| Platform | Implementation |
|---|---|
| **Android** | `SpeechRecognition.start({ language: 'en-IN' or 'hi-IN', maxResults: 1, popup: true })` |
| **Web** | `window.SpeechRecognition || window.webkitSpeechRecognition` with the same locale codes |

Errors (no match, permission denied) show a toast. The editable transcript box lets users correct misrecognitions before sending.

### FCM Push (`native/push.js`)

After login on native:
1. `PushNotifications.requestPermissions()` then `register()`.
2. The `registration` listener saves the token with `arrayUnion` to `users/{uid}.fcmTokens`.
3. Creates the `alerts` channel (importance 5).
4. `pushNotificationActionPerformed`: reads `data.patientUid` and navigates the caregiver app to that patient's view.
5. On logout: `arrayRemove` the token.

---

## 🤖 Agentic AI — The AI Assistant

### High-Level Flow

```
User speaks or types a goal (3–500 chars)
        ↓
1. Emergency pre-check (regex, no LLM) → "Call 108" card if matched
        ↓
2. POST /api/agent/propose (10 req/min per uid)
        ↓
3. runAgent — bounded 6-step tool-calling loop, 25 s timeout
        ↓
4. applyGuards (deterministic post-processing)
        ↓
5. Save agentProposals/{id} (status: pending) to Firestore
        ↓
6. Return { proposalId, proposal } to the client
        ↓
7. User reviews — taps "Approve" (biometric if lock is on)
        ↓
8. POST /api/agent/proposals/:id/approve (the ONLY write path)
        ↓
9. Batched Firestore writes: medications + doseEvents + alerts
```

### The Tool-Calling Loop (`agent/runAgent.js`)

The loop is capped at **6 steps** with a **25-second total timeout**.

| Step | What happens |
|---|---|
| 1 | Build `messages` = [system prompt, user goal] |
| 2 | Call Gemini with the tool definitions. If rate-limited or 5xx, switch to the fallback model once. |
| 3 | If the response has no tool calls, inject "Call submit_proposal" and force that tool on the next turn. |
| 4 | For each tool call: parse arguments, run the tool function, push the result to `messages`. |
| 5 | When `submit_proposal` is called: validate with `proposalSchema`. If invalid, inject the zod issues and retry once. If still invalid, throw `AGENT_INVALID`. |
| 6 | Run `applyGuards` on the validated proposal and return. |

### Agent Tools (all read-only)

| Tool | Arguments | What it does |
|---|---|---|
| `search_drug` | `{ name }` | Resolves an Indian brand or generic name via exact match → generic match → Fuse (≥ 0.6 confidence) |
| `get_current_medications` | — | Returns the user's active medications from Firestore (brand, generics, times, mealRelation) |
| `get_today_doses` | — | Returns today's dose events with time and status |
| `check_interactions` | `{ generics[] }` | Checks the given generics + all current medication generics against the DDInter pair map |
| `build_schedule` | `{ medications[] }` | Calls `buildSchedule(med, mealTimes)` from `@ms/shared` to compute times from the user's meal times |
| `submit_proposal` | `{ kind, summary, medications[], … }` | Submits the final answer; validated by `proposalSchema`; the loop exits on success |

The LLM calls `search_drug` for every medicine the user names, then `build_schedule`, then `check_interactions`, then `submit_proposal`. It has no write tools — it cannot modify Firestore directly.

---

## 🛡️ AI Safety Guards (`agent/guards.js`)

After the tool-calling loop returns a valid proposal, `applyGuards` runs deterministically:

| Guard | What it does |
|---|---|
| **#1 Emergency short-circuit** | Before any LLM call, regex matches overdose, chest pain, breathing difficulty, seizure, suicidal ideation (EN + HI). Returns `{ emergency: true, call: '108' }` immediately. |
| **#2 Medicine resolution** | Every proposed medication is re-resolved against the drug index. Fuzzy matches whose numeric strength differs from what the user said are rejected (wrong strength is unsafe). Unresolved medicines become a warning, not an error. |
| **#3 Schedule rebuild** | Times are always recomputed from `buildSchedule` (using the user's meal times), never trusted from the LLM. |
| **#4 Interaction ground truth** | The DDInter pair map is queried for all generics (proposed + current). Any warning the LLM included that DDInter does not confirm is dropped. Any pair DDInter finds that the LLM omitted is added. Severity is always from DDInter. |
| **#5 Fixed wording** | Interaction warnings are rewritten to the fixed template: `"X and Y may interact (high risk). Please confirm with your doctor or pharmacist."` The LLM's wording is replaced. |
| **#6 Forbidden language filter** | Sentences containing dose-change language ("increase the dose", "stop taking", "take an extra tablet") are replaced with the safe suffix. Applied to summary, precautions, reasons and answer. Covers both English and Hindi patterns. |
| **#7 Reminder count** | The `reminders.count` is always computed from `meds × times.length`, never from the LLM. |

---

## 🔧 Backend Architecture

### Boot Sequence (`server/src/index.js`)

1. `config/env.js` — parse `process.env` with zod; fail fast on missing/invalid variables.
2. `lib/firebase.js` — `initializeApp()` with Application Default Credentials (Cloud Run) or `GOOGLE_APPLICATION_CREDENTIALS` (local).
3. `services/drugIndex.load()` — read `brands.json`, `synonyms.json` and `ddinter_pairs.json` into memory; build the Fuse index and pair `Map`.
4. `createApp(deps)` — Express factory with all middleware and routes.
5. `app.listen(PORT)`.
6. Start the in-process missed-dose checker `setInterval` (every `MISSED_CHECK_INTERVAL_SEC`).
7. Register SIGTERM handler for graceful shutdown.

### Middleware Stack (in order)

```
pino-http (request ID, latency; NO request bodies logged)
  → helmet() (security headers)
  → cors({ origin: allowlist + *.trycloudflare.com })
  → express.json({ limit: '32kb' })
  → rateLimit({ windowMs: 60s, limit: 120 per IP })
  → /health (no auth)
  → /jobs/* (jobsAuth: timing-safe X-Jobs-Secret check)
  → /api/* → requireAuth (Firebase ID token) → requireRole → routes
  → notFound (404)
  → errorHandler (AppError → { error, message }; unknown → 500)
```

### Drug Index (`services/drugIndex.js`)

An in-memory index loaded at startup:

- `brands.json` → Fuse index on `brand` (weight 3), squashed brand (weight 2), `generics` (weight 1), synonyms (weight 1). Threshold 0.35 tolerates voice typos ("glyco met" → "Glycomet").
- `synonyms.json` → `Map<normalised alias, normalised canonical>` for generic synonym normalisation (paracetamol → acetaminophen, acetylsalicylic acid → aspirin …).
- `ddinter_pairs.json` → `Map<"a|b", { level }>` where `a` and `b` are sorted alphabetically.

```js
drugIndex.resolve(name)   // exact brand → exact generic → fuzzy (score ≤ 0.4) → null
drugIndex.search(q, limit) // Fuse search + squashed search, deduped, top N
drugIndex.pair(a, b)       // lookup by normalised pair key
```

### Profile Cache (`middleware/auth.js`)

User profiles are cached in memory for 60 seconds per uid. This keeps role lookups fast and avoids a Firestore read on every request. `invalidateProfile(uid)` is called on caregiver link/unlink.

---

## 📡 API Reference

All `/api/*` routes require `Authorization: Bearer <Firebase ID token>`.

### Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | ❌ | `{ ok: true, version, drugs: <count>, pairs: <count> }` |

### Drugs

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/drugs/search?q=telma&limit=8` | ✅ | Fuzzy search over drug index. `q`: 2–40 chars, `limit`: 1–20. |

```json
// Response
{
  "results": [
    { "id": "telma-40", "brand": "Telma 40", "generics": ["telmisartan"],
      "strength": "40 mg", "form": "tablet", "category": "hypertension",
      "defaultMealRelation": "any", "defaultFrequency": "once" }
  ]
}
```

### Interactions

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/interactions/check` | ✅ | Check 2–20 generic names against the DDInter pair map |

```json
// Request
{ "generics": ["telmisartan", "metformin", "aspirin"] }

// Response
{
  "checked": 3,
  "interactions": [
    { "pair": ["aspirin", "telmisartan"], "severity": "moderate",
      "source": { "name": "DDInter 2.0", "url": "https://ddinter2.scbdd.com/", "license": "CC BY-NC-SA 4.0" } }
  ],
  "unknown": [],
  "disclaimer": "Not finding an interaction does not mean it is safe. Please confirm with your doctor or pharmacist."
}
```

### Agent

| Method | Endpoint | Auth | Role | Rate limit | Description |
|---|---|---|---|---|---|
| `POST` | `/api/agent/propose` | ✅ | patient | 10/min per uid | Run the agentic AI loop |
| `POST` | `/api/agent/proposals/:id/approve` | ✅ | patient | — | Write medications + dose events to Firestore |
| `POST` | `/api/agent/proposals/:id/reject` | ✅ | patient | — | Mark proposal as rejected |

```json
// POST /api/agent/propose — Request
{ "goal": "I take Telma 40 for BP and Glycomet 500 for diabetes, make a schedule", "locale": "en" }

// Response (normal)
{
  "proposalId": "abc123",
  "proposal": {
    "kind": "schedule",
    "summary": "Here is a simple schedule for your two medicines…",
    "medications": [
      { "brand": "Telma 40", "generics": ["telmisartan"], "strength": "40 mg",
        "form": "tablet", "dosePerIntake": 1, "frequency": "once",
        "mealRelation": "any", "times": ["08:15"] }
    ],
    "reminders": { "count": 2, "description": "2 reminders a day" },
    "warnings": [],
    "precautions": ["Take Telma 40 at the same time each day for best effect."],
    "reasons": [
      { "item": "Telma 40", "why": "Once daily is standard for telmisartan." }
    ]
  }
}

// Response (emergency)
{ "emergency": true, "message": "This sounds like an emergency. Please call 108…", "call": "108" }

// POST /api/agent/proposals/:id/approve — Response
{ "medicationIds": ["medId1", "medId2"], "doseEventsCreated": 14 }
```

### Caregiver

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `POST` | `/api/caregiver/invite` | ✅ | patient | Generate a 6-digit invite code (valid 10 min) |
| `POST` | `/api/caregiver/link` | ✅ | caregiver | Link to a patient using the 6-digit code |
| `GET` | `/api/caregiver/links` | ✅ | either | Names of linked caregivers or patients |
| `DELETE` | `/api/caregiver/link/:otherUid` | ✅ | either | Unlink. Either side may call it. |

```json
// POST /api/caregiver/invite — Response
{ "code": "482917", "expiresAt": "2026-11-29T10:00:00.000Z" }

// POST /api/caregiver/link — Request
{ "code": "482917" }
// Response
{ "patientUid": "uid123", "patientName": "Ramesh" }
```

> **Rate limit on `/api/caregiver/link`:** 5 attempts per minute per uid to prevent code brute-forcing.

### Jobs (internal)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/jobs/check-missed` | X-Jobs-Secret header | Runs `checkMissed` + `checkRefills`. Called by Cloud Scheduler every 5 min. Also runs in-process every 60 s. |

---

## 🗄️ Firestore Data Model

```
users/{uid}
  ├─ name, age, role ('patient'|'caregiver'), language ('en'|'hi')
  ├─ mealTimes: { wake, breakfast, lunch, dinner, bed }  (HH:mm)
  ├─ timezone: 'Asia/Kolkata'
  ├─ caregiverIds: string[]    (patient only)
  ├─ patientIds:   string[]    (caregiver only)
  ├─ fcmTokens:    string[]    (all native users)
  ├─ biometricEnabled: boolean
  │
  ├─ medications/{medId}
  │   brandName, generics[], strength, form, dosePerIntake, frequency,
  │   mealRelation, times[], startDate, endDate, stockCount, refillThreshold,
  │   color, notes, active, createdBy ('manual'|'agent'), proposalId?, createdAt, updatedAt
  │
  ├─ doseEvents/{doseEventId}        ← ID format: {medId}_{yyyyMMdd}_{HHmm}
  │   medId, brandName, scheduledAt (Timestamp), status, takenAt, missedAt, skipReason, source
  │
  ├─ alerts/{alertId}
  │   type ('missed'|'refill'|'interaction'), message, severity?,
  │   medId?, doseEventId?, brandName?, scheduledAt?,
  │   createdAt, acknowledged, pushed
  │
  └─ healthRecords/{recordId}
      type ('condition'|'allergy'|'visit'|'test'|'note'), title, date, details, createdAt

agentProposals/{proposalId}
  uid, goal, locale, proposal (proposalSchema), model, status ('pending'|'approved'|'rejected'),
  createdAt, decidedAt?, rejectReason?

invites/{code}
  patientUid, patientName, expiresAt
```

### Key Indexes (from `firestore.indexes.json`)

| Collection | Fields | Scope | Used by |
|---|---|---|---|
| `doseEvents` | `status ASC`, `scheduledAt ASC` | collection-group | `checkMissed` job |
| `doseEvents` | `scheduledAt ASC` | collection | `useDoseEvents` hook |
| `alerts` | `pushed ASC`, `type ASC`, `createdAt DESC` | collection | `checkRefills` job |

---

## 🔐 Firestore Security Rules

The rules enforce ownership at the data layer — the API is not the only line of defence.

```
users/{uid}:
  read: uid == request.auth.uid OR uid in caregiverOf(request.auth.uid)
  write: uid == request.auth.uid

users/{uid}/medications:
  read: uid == request.auth.uid OR isCaregiverOf(uid)
  write: uid == request.auth.uid

users/{uid}/doseEvents:
  read: uid == request.auth.uid OR isCaregiverOf(uid)
  write: uid == request.auth.uid

users/{uid}/alerts:
  read: uid == request.auth.uid OR isCaregiverOf(uid)
  write: uid == request.auth.uid    (server uses Admin SDK, bypasses rules)

users/{uid}/healthRecords:
  read: uid == request.auth.uid OR isCaregiverOf(uid)
  write: uid == request.auth.uid

agentProposals/{id}:
  read: resource.data.uid == request.auth.uid
  write: resource.data.uid == request.auth.uid   (approve/reject go through the API, not direct)
```

> `isCaregiverOf(uid)` checks `get(/users/{uid}).data.caregiverIds.hasAny([request.auth.uid])`. Deploy rules with `npm run rules:deploy -w server`.

---

## ⏰ Background Jobs

### `checkMissed` — Missed-Dose Detector

```
cutoff = now − MISSED_GRACE_MINUTES (30 min)
query  = collectionGroup('doseEvents')
           .where('status', '==', 'pending')
           .where('scheduledAt', '<', cutoff)
           .limit(300)

for each doc:
  uid = doc.ref.parent.parent.id
  update status → 'missed', missedAt    (with lastUpdateTime precondition — a concurrent Taken tap wins)
  created = alerts.createOnce(uid, `missed_{doseId}`, { type: 'missed', … })
  if created:
    fcm.sendToUsers(patient.caregiverIds, "Missed dose: Telma 40 at 8:30 AM · Ramesh")
```

**Idempotent:** `createOnce` uses Firestore's `.create()` which fails if the document already exists, so a push fires exactly once per alert.

**Runs:**
- In-process `setInterval` every 60 seconds (configurable via `MISSED_CHECK_INTERVAL_SEC`).
- Via `POST /jobs/check-missed` triggered by Cloud Scheduler every 5 minutes (production).

### `checkRefills` — Refill Push Relay

```
query = alerts
  .where('type', '==', 'refill')
  .where('pushed', '==', false)
  .where('createdAt', '>', now - 24h)

for each alert:
  set pushed = true (with lastUpdateTime precondition)
  fcm.sendToUsers(patient.caregiverIds, "Telma 40 running low: 4 tablets (2 days)")
```

The client is the source of truth for stock counts; the server only relays.

---

## 📲 FCM Push Notifications

### Push Flow: Missed Dose

```
Server checkMissed() job
  → creates alert (createOnce — idempotent)
  → fcm.sendToUsers(caregiverIds, { title, body, data: { patientUid } })
     → reads users/{uid}.fcmTokens
     → messaging.sendEachForMulticast({ tokens, android: { priority: 'high', channelId: 'alerts' } })
     → prunes dead tokens (registration-token-not-registered)

Caregiver phone receives push (even if the app is in background or killed)
  → pushNotificationActionPerformed: navigates to /c/patients/{patientUid}
```

### Push Channel on Receiver

```java
// Created by native/push.js on first login
createChannel({ id: 'alerts', name: 'Caregiver alerts', importance: 5 })
```

---

## 🧪 Drug Data Pipeline

Drug data lives in `server/data/` and is built from raw sources by the scripts in `data-prep/`.

### Input Sources

| File | Source | License |
|---|---|---|
| `data-prep/brands.csv` | Curated by the team (150+ Indian brands, common generics) | — |
| `data-prep/ddinter/` | DDInter 2.0 CSV downloads | CC BY-NC-SA 4.0 |

### Build Scripts

```bash
node data-prep/build-brands.js    # brands.csv → server/data/brands.json
node data-prep/build-ddinter.js   # filter to our generics → server/data/ddinter_pairs.json
```

`brands.json` schema per entry:
```json
{
  "id": "telma-40",
  "brand": "Telma 40",
  "generics": ["telmisartan"],
  "strength": "40 mg",
  "form": "tablet",
  "category": "hypertension",
  "defaultMealRelation": "any",
  "defaultFrequency": "once"
}
```

`ddinter_pairs.json` schema:
```json
{ "pairs": { "aspirin|telmisartan": { "level": "moderate" } } }
```

`synonyms.json` maps common variant names to the DDInter canonical name:
```json
{ "synonyms": { "paracetamol": "acetaminophen", "acetylsalicylic acid": "aspirin" } }
```

---

## ♿ Accessibility & Elderly-First UX

| Rule | Implementation |
|---|---|
| **Large base font** | 18 px base; large-text mode: 22 px root → everything scales via `rem` |
| **Touch targets** | Minimum 48 × 48 px; primary actions 56 px tall |
| **Contrast** | WCAG AA in both light and dark themes |
| **Colour is never the only signal** | Severity uses icon + word + colour |
| **One primary action per screen** | No competing calls to action |
| **No swipe-only gestures** | All actions are tappable |
| **Confirmation sheets** | Required for all destructive actions |
| **12-hour clock + word label** | "8:30 AM · Morning" (common in India) |
| **Plain words** | "Medicine" not "Medication entity"; "Missed" not "Non-adherent" |
| **Icons + text always paired** | No icon-only buttons |
| **Focus outlines** | Visible in both themes; accessible names on all buttons (`aria-label`) |
| **Loading states** | Carry a reassuring label ("Checking your medicines…") |
| **Error recovery** | Agent failures offer "Add manually instead"; an `ErrorBoundary` with a Reload button covers crashes |

---

## 🌐 Offline Behaviour

| Action | Offline result |
|---|---|
| View Today / Medicines / History | Served from the Firestore cache; `OfflineBanner` and "showing saved data" hint shown |
| Mark taken / Skip | Queued write; UI updates instantly from local snapshot; syncs on reconnect |
| Add / edit medicine manually | Works fully offline; doses generated on the device; interaction check skipped (retried on reconnect) |
| Reminders | Completely unaffected — scheduled on-device |
| AI Assistant | Disabled with message: "The assistant needs internet. You can still add medicines manually." |
| Invite caregiver | Disabled (needs the API) |
| Drug autocomplete | Falls back to Fuse.js over bundled top-150 list |

Offline status is detected via `@capacitor/network` on native and `navigator.onLine` on web.

---

## ☁️ Deployment

### Backend — Render (Docker, free tier)

The `render.yaml` blueprint at the repo root configures this automatically.

| Setting | Value |
|---|---|
| Runtime | Docker |
| Dockerfile | `MediSaathi/server/Dockerfile` |
| Region | Singapore |
| Health check | `GET /health` |
| Secrets (set in Render dashboard) | `GEMINI_API_KEY`, `JOBS_SECRET`, `service-account.json` |

Environment variables from `render.yaml`:

```yaml
NODE_ENV: production
FIREBASE_PROJECT_ID: YOUR_FIREBASE_PROJECT_ID
GOOGLE_APPLICATION_CREDENTIALS: /etc/secrets/service-account.json
CORS_ORIGINS: https://localhost,capacitor://localhost,http://localhost,http://localhost:5173
```

> ⚠️ **Free tier spin-down:** Render free tier spins down after 15 minutes of inactivity. The first request after wakeup takes ~30–50 s. The `.github/workflows/keepalive.yml` workflow pings `/health` every 14 minutes during demo hours to prevent this.

### Frontend — Firebase Hosting (web caregiver dashboard)

```bash
cd MediSaathi
npm run build -w client          # vite build
npx firebase deploy --only hosting
```

### Demo Tunnel — cloudflared

```bash
cloudflared tunnel --url http://localhost:8080
# Copy the https://xxxx.trycloudflare.com URL
# Set VITE_API_BASE_URL to that URL in client/.env.android.local
# Rebuild the Android assets: npm run android:sync -w client
```

> ⚠️ **Venue Wi-Fi note:** Some networks reset connections to `api.trycloudflare.com`. Use USB with `adb reverse tcp:8080 tcp:8080` as a fallback.

---

## 🧪 Testing

### Server Tests

```bash
cd MediSaathi/server
npm test                 # node --test "test/**/*.test.js"
```

| Test file | What it covers |
|---|---|
| `app.test.js` | Express app factory, middleware, route mounting |
| `auth.test.js` | `requireAuth`, `requireRole`, profile cache |
| `checkMissed.test.js` | Missed-dose detection, alert idempotency, precondition race |
| `drugs.test.js` | Drug index search, resolve, interaction lookup |
| `jobs.test.js` | `checkMissed` + `checkRefills` pipeline |
| `push.test.js` | FCM `sendToUsers`, dead-token pruning |
| `runJobs.test.js` | In-process job runner |

### Shared Package Tests

```bash
cd MediSaathi/shared
npm test
```

| Test file | What it covers |
|---|---|
| `doseEvents.test.js` | `generateDoseEvents` correctness, boundary dates, IST conversion |
| `ids.test.js` | Deterministic ID generation, hash collisions |
| `schedule.test.js` | `buildSchedule` for all frequency + meal relation combinations |
| `schemas.test.js` | zod schema validation |

### Manual API Testing

```bash
# Health check
curl http://localhost:8080/health

# Drug search
curl "http://localhost:8080/api/drugs/search?q=telma" \
  -H "Authorization: Bearer <idToken>"

# Interaction check
curl -X POST http://localhost:8080/api/interactions/check \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <idToken>" \
  -d '{ "generics": ["telmisartan", "aspirin"] }'

# Agent propose
curl -X POST http://localhost:8080/api/agent/propose \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <idToken>" \
  -d '{ "goal": "I take Telma 40 for BP, make a schedule", "locale": "en" }'
```

> Get a Firebase ID token from the Firebase Auth REST API or by calling `auth.currentUser.getIdToken()` in the browser console after logging in.

---

## 🔧 Troubleshooting

| Problem | Solution |
|---|---|
| **"The assistant is not set up yet."** (503) | `GEMINI_API_KEY` is missing from `server/.env`. Set it and restart the server. |
| **Reminders not firing on Android** | Open Profile → "Make sure reminders ring" → turn on sound and "Override Do Not Disturb" for the **MediSaathi Medicine reminders** channel. |
| **Fingerprint button not appearing on Login** | Make sure you answered "Yes" to the "Use fingerprint next time?" prompt after the first password login. If you said no, enable it from Profile → Biometric lock. |
| **`google-services.json` build error** | Download it from Firebase Console → Project Settings → Your Android app → `google-services.json` and place it at `client/android/app/google-services.json`. |
| **Cloudflared tunnel not starting** | The venue Wi-Fi may block `api.trycloudflare.com`. Use `adb reverse tcp:8080 tcp:8080` and `VITE_API_BASE_URL=http://localhost:8080` instead. |
| **Render service sleeping** | The free tier spins down after 15 min of inactivity. The first request wakes it up (~30–50 s). Check the keepalive workflow is running. |
| **"Invalid environment" on server startup** | A required env variable is missing or invalid. The error message prints the bad fields. Check `server/.env` against `server/src/config/env.js`. |
| **Firestore permission denied** | The security rules may not be deployed. Run `npm run rules:deploy -w server`. |
| **Drug search returns nothing** | The drug index may have failed to load. Check the server startup logs for `drugIndex.load()` errors. Confirm `server/data/brands.json` exists. |
| **Agent takes >25 s and returns 504** | Gemini is slow or rate-limited. The agent will retry on the fallback model automatically. If it still times out, ask the user to try again. |
| **Hindi UI not showing** | Confirm `client/src/i18n/hi.json` exists. The language switch in Profile → Display updates the `ui.language` Zustand store and saves to Preferences. |
| **APK crashes on launch** | Check `adb logcat` for the crash report. Common causes: `google-services.json` mismatch (package name), missing `INTERNET` permission, Capacitor plugin peer-dep mismatch. |

---

## 🗺️ Known Limitations & Next Steps

### Cut from the Hackathon Build (Time Constraints)

> **Present these as "next steps" in the demo — don't try to demo them:**

| Feature | Why cut | What it needs |
|---|---|---|
| Native DND bypass / alarm-style full-screen reminders | Alarm audio stream + `USE_FULL_SCREEN_INTENT` requires Play Store review | `USE_EXACT_ALARM` policy compliance |
| Token-based biometric login | We store the password in the Keystore as a demo trade-off | Firebase custom token or a revocable server-issued token |
| Web push for caregiver dashboard | FCM web push requires a service worker and VAPID keys | Firebase Cloud Messaging web setup |
| Cloud Run + Cloud Scheduler | The challenge suggests GCP; we used Render for speed | GCP project, `gcloud run deploy`, scheduler job |
| iOS support | Push notifications need a paid Apple Developer account | Apple Developer enrollment, `APNs` key in Firebase |
| More Indian languages | Time constraint | Add more JSON dictionaries to `i18n/` |
| Prescription photo → medicines | OCR + LLM extraction | Google Document AI or Gemini Vision |
| Exact-alarm explainer screen | Prototype uses `USE_EXACT_ALARM` (acceptable for sideloaded APK) | Full `SCHEDULE_EXACT_ALARM` flow with settings deep-link |
| Snooze follow-up notifications | Cut in M6 for time | Restore the follow-up reminder at +30 min |
| Agent evaluation script | `scripts/eval-agent.js` stub | A golden test set for the agent |
| Rules emulator tests | No time | Firebase emulator suite |

---

## 📄 License & Attributions

| Resource | License | Notes |
|---|---|---|
| **DDInter 2.0** drug interaction pairs | CC BY-NC-SA 4.0 | © Shen Lab, Central South University. `public/ddinter-attribution.txt` |
| **Indian brand→generic map** | Internal, team-curated | ~150 entries covering the demo |
| **MediSaathi source code** | MIT | See `LICENSE` |

> **Medical disclaimer:** MediSaathi helps you remember your medicines. It does not give medical advice. Always confirm any medicine decision with your doctor or pharmacist.
>
> *मेडीसाथी आपको दवाइयाँ याद दिलाने में मदद करता है। यह डॉक्टरी सलाह नहीं देता। दवा से जुड़ा कोई भी फ़ैसला हमेशा अपने डॉक्टर या फार्मासिस्ट से पूछकर ही लें।*

---

## 👥 Team

Built in 24 hours for the **Microland Hackathon** — Hybrid Mobile App track.

> *"Phones get silenced. People sleep through reminders. If a dose is still not taken 30 minutes after its time, MediSaathi flags it and the caregiver is notified."*
