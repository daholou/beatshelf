import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { createAudioEngine } from './audio/engine.ts';
import { connectMediaSession } from './state/mediaSession.ts';
import { decodeMix } from './state/urlState.ts';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const initial = decodeMix(location.hash);
const engine = createAudioEngine(initial.mix);
connectMediaSession(engine);

createRoot(root).render(
  <StrictMode>
    <App engine={engine} initial={initial} />
  </StrictMode>,
);
