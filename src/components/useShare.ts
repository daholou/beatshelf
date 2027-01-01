import { useEffect, useRef, useState } from 'react';
import type { MixState } from '../state/mix.ts';
import { writeLink } from '../state/urlState.ts';
import { browserWays, shareLink } from './shareLink.ts';

const HIDE_AFTER_MS = 4000;

export interface ShareNotice {
  link: string;
  copied: boolean;
}

/** Shares the mix. The notice says what happened, when the browser doesn't show it itself. */
export function useShare(mix: MixState) {
  const [last, setLast] = useState<ShareNotice & { mix: MixState }>();
  const button = useRef<HTMLButtonElement>(null);
  const notice = last?.mix === mix ? last : undefined; // an older link no longer matches the mix

  useEffect(() => {
    if (!last?.copied) return;
    const timer = setTimeout(() => setLast(undefined), HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [last]);

  async function share() {
    setLast(undefined);
    const link = writeLink(mix);
    const result = await shareLink(link, browserWays());
    if (result === 'copied' || result === 'manual') setLast({ mix, link, copied: result === 'copied' });
  }

  function dismiss() {
    setLast(undefined);
    button.current?.focus(); // the button just pressed is about to disappear
  }

  return { notice, share, dismiss, button };
}
