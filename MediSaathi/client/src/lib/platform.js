import { Capacitor } from '@capacitor/core';

/** True inside the Android app (Capacitor WebView), false on the web. */
export const isNative = Capacitor.isNativePlatform();
export const platformName = Capacitor.getPlatform();
