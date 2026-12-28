import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { createAudioEngine } from './audio/engine.ts';
import { connectMediaSession } from './state/mediaSession.ts';
import { DEFAULT_MIX } from './state/presets.ts';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const engine = createAudioEngine(DEFAULT_MIX);
connectMediaSession(engine);

createRoot(root).render(
  <StrictMode>
    <App engine={engine} initialMix={DEFAULT_MIX} />
  </StrictMode>,
);
