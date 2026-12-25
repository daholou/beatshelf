import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Audition } from './Audition.tsx';
import { AuditionPlayer } from './player.ts';
import '../index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <Audition player={new AuditionPlayer(1, 0.5)} />
  </StrictMode>,
);
