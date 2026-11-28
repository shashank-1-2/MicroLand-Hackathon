# DoseDay: medicine reminder (web + mobile)

Folders: `server/` (Express + PostgreSQL), `web/` (React), `mobile/` (Expo shell).
Needs Node.js (current LTS). Android builds also need Android Studio.

## 1. Database and backend
1. Create a free PostgreSQL database (Neon or Supabase) and copy its connection string.
2. Run:

       cd server
       cp .env.example .env      # paste DATABASE_URL
       npm install
       npm run db:setup
       npm run dev

## 2. Web (second terminal)

    cd web
    cp .env.example .env
    npm install
    npm run dev                  # open http://localhost:5173

## 3. Deploy
- Backend on Render: root `server`, build `npm install`, start `npm start`; set DATABASE_URL, APP_TZ, WEB_ORIGIN.
- Web on Vercel: root `web`; set VITE_API_URL to the Render URL.
- WEB_ORIGIN must equal the Vercel URL, without a trailing slash.

## 4. Mobile (outside this folder first, then copy App.js in)

    npx create-expo-app@latest doseday-mobile --template blank
    cd doseday-mobile
    npx expo install react-native-webview react-native-safe-area-context expo-notifications expo-local-authentication expo-secure-store @react-native-async-storage/async-storage expo-speech-recognition

Add to the "expo" section of app.json:

    "plugins": ["expo-notifications", "expo-local-authentication", "expo-secure-store", "expo-speech-recognition"]

Replace App.js with `mobile/App.js`, set SITE, connect an Android phone (USB debugging), then:

    npx expo run:android

## Limits
- One user and no login. Anyone with the URL can see the data, so use sample data only.
- The PIN protects medicine changes, not viewing, notes or dose marking. Set it right after deploying.
- Phone reminders cover up to 60 doses within about 14 days; opening the app refreshes them.
- Without LLM settings, the Helper only reads "Name 500mg" pairs and suggests 08:00.
- Not included: languages, encrypted or Drive backup, custom sounds, buttons inside notifications.
- This is not medical advice.
