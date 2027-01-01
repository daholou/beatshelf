/** What came of sharing. `manual` means that the user has to copy the link. */
export type ShareResult = 'shared' | 'cancelled' | 'copied' | 'manual';

/** What the browser offers. Both are missing in some browsers, and without https. */
interface Ways {
  share?: (link: string) => Promise<void>;
  copy?: (link: string) => Promise<void>;
}

/** Opens the browser's share window, or else copies the link. */
export async function shareLink(link: string, { share, copy }: Ways): Promise<ShareResult> {
  try {
    if (share) {
      await share(link);
      return 'shared';
    }
  } catch (error) {
    // The window was closed without sharing, or is already open. Any other error: copy instead.
    if (error instanceof Error && ['AbortError', 'InvalidStateError'].includes(error.name)) return 'cancelled';
  }
  try {
    if (copy) {
      await copy(link);
      return 'copied';
    }
  } catch {
    // Not allowed.
  }
  return 'manual';
}

export function browserWays(): Ways {
  // Missing in some browsers, whatever the types say.
  const { clipboard } = navigator as { clipboard?: Clipboard };
  return {
    share: 'share' in navigator ? (url) => navigator.share({ title: 'BeatShelf', url }) : undefined,
    copy: clipboard && ((link) => clipboard.writeText(link)),
  };
}
