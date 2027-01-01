import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { App } from './App.tsx';
import { createAudioEngine } from './audio/engine.ts';
import { createI18n } from './i18n/i18n.ts';
import { loadLanguage } from './i18n/language.ts';
import { connectMediaSession } from './state/mediaSession.ts';
import { loadMix } from './state/savedMix.ts';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const initial = loadMix();
const i18n = createI18n(loadLanguage());
const engine = createAudioEngine(initial.mix);
connectMediaSession(engine);

createRoot(root).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <App engine={engine} initial={initial} />
    </I18nextProvider>
  </StrictMode>,
);
