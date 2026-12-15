import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts are bundled (not fetched) so text looks the same offline in the APK (DESIGN.md §3).
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/noto-sans/400.css';
import '@fontsource/noto-sans/600.css';
import '@fontsource/noto-sans/700.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import '@fontsource/noto-sans-devanagari/700.css';
import './index.css';
import { App } from './app/App.jsx';
import { useUi } from './store/ui.js';
import { useSession } from './store/session.js';
import { initNative } from './native/init.js';
import { initTextZoom } from './lib/textZoom.js';

initTextZoom();
useUi.getState().init();
useSession.getState().init();
initNative();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
