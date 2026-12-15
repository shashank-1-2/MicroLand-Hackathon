# MediSaathi

A medicine companion for elderly people in India, with a safety net for the family member who looks after them. Built in 24 hours for the Microland hackathon.

- **Patient (Android app):** today's doses with large buttons, reminders that ring with the app closed and offline, a **Taken** button on the notification itself, fingerprint sign-in and app lock, English and Hindi, and a medical history.
- **AI assistant:** say or type *"I take Telma 40 for BP, Glycomet 500 and Ecosprin 75"* and it proposes a schedule built around your meal times, flagging known drug interactions. Nothing is saved until you approve it (with your fingerprint when the app lock is on).
- **Caregiver (Android app or web):** live view of each linked patient. A dose still not taken 30 minutes after its time raises a red alert and a **push notification** on the caregiver's phone, as does low stock.

**Install:** on an Android phone (7.0+), open **https://github.com/shashank-1-2/MicroLand-Hackathon/releases/latest/download/MediSaathi.apk** and install the downloaded file ([release notes](https://github.com/shashank-1-2/MicroLand-Hackathon/releases/latest)), or scan:

<img src="docs/download-qr.png" alt="QR code: download the MediSaathi APK" width="220"> **Web app** (caregiver dashboard, or try it without installing): **https://YOUR-APP.vercel.app**. The API runs at `https://YOUR-RENDER-SERVICE.onrender.com`.

> MediSaathi helps you remember your medicines. It does not give medical advice. Always confirm any medicine decision with your doctor or pharmacist.

## How it fits together

```
Android app (React + Capacitor)  ──Firestore (offline cache)──►  Firebase Auth + Firestore
        │  local reminders, fingerprint, FCM                           ▲
        └──HTTPS──►  API (Express, Render)  ──firebase-admin────────────┘
                       ├─ /api/agent/*   Gemini, propose → approve (the only server write path)
                       ├─ /api/drugs/*   seed brand list + DDInter interaction pairs
                       ├─ /api/caregiver/* invite codes, linking
                       └─ 60 s job: missed doses → alert + FCM push; refill alerts → push
```

| Folder | What's in it |
|---|---|
| `shared/` | Pure logic used by both sides: schedule from meal times, dose IDs, zod schemas (`@ms/shared`) |
| `server/` | Express 5 API, AI agent with safety guards, missed-dose/refill jobs, FCM |
| `client/` | React 18 + Vite + Tailwind v4 web app, wrapped as an Android app with Capacitor 8 |
| `firestore.rules` | Security rules (each user reads and writes only their own data; caregivers read their patients') |

Design notes and the full plan are in `../PLAN.md`.

## Run it

Needs Node 20+, a Firebase project (Email/Password auth + Firestore) and a Gemini API key.

```bash
npm install                                   # all workspaces
cp server/.env.example server/.env            # fill in GEMINI_API_KEY, FIREBASE_PROJECT_ID, JOBS_SECRET
                                              # and put the service-account JSON at server/service-account.json
cp client/.env.example client/.env.local      # Firebase web config + VITE_API_BASE_URL=http://localhost:8080
npm run dev -w server                         # API on :8080 (also runs the 60 s missed-dose job)
npm run dev -w client                         # web app on :5173
npm test                                      # shared + server unit tests
```

Firestore setup (once): `npm run rules:deploy -w server`, then create the two composite indexes in `firestore.indexes.json` (the console link appears in the server log the first time a job needs one).

### Android app

```bash
source ~/.local/android-dev/env.sh            # JDK 21 + Android SDK
# Phone on USB:  adb reverse tcp:8080 tcp:8080  and  VITE_API_BASE_URL=http://localhost:8080
# No cable:      cloudflared tunnel --url http://localhost:8080  and put the https URL in client/.env.android.local
npm run android:sync -w client                # vite build --mode android + cap sync
cd client/android && ./gradlew assembleDebug  # app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Needs `client/android/app/google-services.json` from a Firebase Android app with package `com.medisaathi.app` (gitignored).

**Xiaomi / Redmi / POCO phones:** turn on **Autostart** for MediSaathi and set battery saver to **No restrictions**. Otherwise MIUI stops the app when it's swiped away, and reminders and pushes don't show.

## Deploy

**API on Render (free tier, Docker, Singapore).** `Dockerfile` + `../render.yaml` describe the service. `scripts/render-deploy.sh` drives the Render API, reading the Render key from `~/.config/render-api-key` and secrets from gitignored local files (`server/.env` for `GEMINI_API_KEY`, `server/.env.render.local` for the production `JOBS_SECRET`, `server/service-account.json` uploaded as a secret file):

```bash
bash scripts/render-deploy.sh create    # once; afterwards every push to main auto-deploys
bash scripts/render-deploy.sh status    # URL + latest deploy
bash scripts/render-deploy.sh secrets   # re-upload env vars + secret file, then: deploy
```

The free tier sleeps after 15 min idle, which also pauses the 60 s missed-dose loop. `.github/workflows/keepalive.yml` pings `/health` and runs `/jobs/check-missed` every 5 min (repo secrets `API_URL`, `JOBS_SECRET`); GitHub may delay scheduled runs.

**Web app on Vercel.** Project `medisaathi`, root directory `MediSaathi`, auto-deploys every push to `main` using `vercel.json` (build `npm run build -w client`, output `client/dist`, SPA fallback). `client/.env.production` holds the public Firebase web config; `/api/*` is forwarded to the Render API by a Vercel rewrite, so the browser stays same-origin and Render needs no CORS entry.

**Release APK.** Put the Firebase web config in `client/.env.local` and `VITE_API_BASE_URL=<Render URL>` in `client/.env.release.local`; signing reads `client/android/keystore.properties` (gitignored; the keystore is outside the repo, so keep a backup: losing it means users must uninstall to update).

```bash
npm run android:release -w client   # → client/android/app/build/outputs/apk/release/app-release.apk
# bump versionCode/versionName in app/build.gradle first; upload the APK twice (versioned + MediSaathi.apk,
# which keeps .../releases/latest/download/MediSaathi.apk pointing at the newest build)
cp app-release.apk MediSaathi-X.Y.apk && cp app-release.apk MediSaathi.apk
gh release create vX.Y.Z MediSaathi-X.Y.apk MediSaathi.apk
```

## Demo

```bash
npm run seed:demo -w server -- --reset        # Ramesh (72) + Priya (caregiver), linked
npm run seed:demo -w server -- --trigger-missed   # during the demo: a missed dose → push to Priya within ~1 min
```

| Account | Role | What it shows |
|---|---|---|
| `ramesh@medisaathi.test` | Patient | Telma 40, Glycomet 500 (low stock), Ecosprin 75; a week of history; one missed dose today; a reminder 2 min after seeding; health record |
| `priya@medisaathi.test` | Caregiver | Ramesh's live card with the missed-dose and refill alerts |

Passwords are generated on the first run and saved in `server/scripts/demo-accounts.local.json` (gitignored). Open the app as Ramesh once while online after seeding so the reminder is scheduled on the phone.

## Safety and privacy

- The AI agent has no write tools. It only proposes; the approve endpoint re-validates and writes. Guards outside the LLM block duplicates, unknown drugs and dosing advice, and every interaction warning ends with "confirm with your doctor or pharmacist". Emergency words ("chest pain", "सीने में दर्द") skip the LLM and show a call-108 card.
- Secrets stay on the server; logs carry no medicine names, patient names or tokens.
- Prototype trade-off: fingerprint sign-in keeps the password in the Android Keystore. A production build would store a revocable token instead.

## Data and credits

- Drug interactions: a seed subset of **DDInter 2.0** (CC BY-NC-SA 4.0), marked `SEED` in `server/data/`. Not a complete or clinical database.
- Indian brand names: a hand-made seed list of about 40 common brands.
