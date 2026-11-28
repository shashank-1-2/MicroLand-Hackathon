import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import * as Auth from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import Storage from '@react-native-async-storage/async-storage';
import { ExpoSpeechRecognitionModule as Speech, useSpeechRecognitionEvent } from 'expo-speech-recognition';

const SITE = 'https://YOUR-APP.vercel.app'; // no trailing slash

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function allowed() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('doses', {
      name: 'Dose reminders', importance: Notifications.AndroidImportance.MAX,
    });
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

// doses: [{ name, dosage, at }] for the coming days
async function schedule(doses) {
  if (!(await allowed())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const d of doses) {
    const date = new Date(d.at);
    if (date <= new Date()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Medicine time', body: `${d.name} ${d.dosage}`, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'doses' },
    });
  }
}

export default function App() {
  const web = useRef(null);
  const queue = useRef(Promise.resolve()); // one scheduling run at a time
  const [dark, setDark] = useState(false);
  const [cache, setCache] = useState([]);

  useEffect(() => {
    Storage.getItem('upcoming').then((s) => s && setCache(JSON.parse(s)));
  }, []);

  const send = (type, payload) => web.current?.injectJavaScript(
    `window.dispatchEvent(new CustomEvent('native', { detail: ${JSON.stringify({ type, payload })} })); true;`
  );

  useSpeechRecognitionEvent('result', (e) => send('TRANSCRIPT', e.results[0]?.transcript || ''));

  async function onMessage(event) {
    if (!event.nativeEvent.url.startsWith(SITE)) return;
    const { type, payload } = JSON.parse(event.nativeEvent.data);
    if (type === 'SCHEDULE_ALARMS') {
      setCache(payload);
      await Storage.setItem('upcoming', JSON.stringify(payload));
      queue.current = queue.current.then(() => schedule(payload)).catch(console.warn);
    }
    if (type === 'REFILL_ALERT' && (await allowed())) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Refill needed', body: `${payload.name}: ${payload.stock_count} left` },
        trigger: null,
      });
    }
    if (type === 'REQUEST_UNLOCK') {
      const pin = await SecureStore.getItemAsync('pin');
      const ok = pin && (await Auth.authenticateAsync({ promptMessage: 'Caregiver unlock' })).success;
      send('UNLOCK_RESULT', ok ? pin : null);
    }
    if (type === 'SAVE_PIN') await SecureStore.setItemAsync('pin', payload);
    if (type === 'CLEAR_PIN') await SecureStore.deleteItemAsync('pin');
    if (type === 'TOGGLE_THEME') setDark(payload === 'dark');
    if (type === 'START_VOICE') {
      const permission = await Speech.requestPermissionsAsync();
      if (permission.granted) Speech.start({ lang: 'en-IN' });
    }
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: dark ? '#0e1716' : '#f6f1e7' }}>
        <WebView
          ref={web}
          source={{ uri: SITE }}
          onMessage={onMessage}
          domStorageEnabled
          onShouldStartLoadWithRequest={(r) => r.url === SITE || r.url.startsWith(`${SITE}/`)}
          renderError={() => (
            <ScrollView style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 20 }}>
              <Text style={{ fontSize: 24, color: '#000' }}>Offline: upcoming doses</Text>
              {cache.map((d, i) => (
                <Text key={i} style={{ fontSize: 20, color: '#000', marginTop: 12 }}>
                  {new Date(d.at).toLocaleString()} · {d.name} {d.dosage}
                </Text>
              ))}
            </ScrollView>
          )}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
