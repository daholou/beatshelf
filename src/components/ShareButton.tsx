import { useRef, useState } from 'react';
import type { MixState } from '../state/mix.ts';
import { writeLink } from '../state/urlState.ts';

interface Shared {
  mix: MixState;
  link: string;
  copied: boolean;
}

/** Moves to the link once it appears, selected and ready to copy. */
const focus = (input: HTMLInputElement | null) => input?.focus();

export function ShareButton({ mix }: { mix: MixState }) {
  const button = useRef<HTMLButtonElement>(null);
  const [last, setLast] = useState<Shared>();
  const shared = last?.mix === mix ? last : undefined; // an older link no longer matches the mix

  async function share() {
    const link = writeLink(mix);
    let copied = true;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      copied = false; // not allowed, or missing: browsers only offer it on https and localhost
    }
    setLast({ mix, link, copied });
  }

  return (
    <>
      <div className="relative">
        <button
          ref={button}
          type="button"
          onClick={() => void share()}
          className="chip focus-ring border border-edge"
        >
          Share
        </button>
        {/* Below the button, over free space, so that nothing moves when it appears. */}
        <output className="absolute top-full right-0 text-sm whitespace-nowrap text-dim">
          {shared?.copied && 'Link copied'}
        </output>
      </div>
      {shared && !shared.copied && (
        <div className="flex w-full items-end gap-3 rounded-xl bg-raised p-3">
          <label className="grid min-w-0 flex-1 gap-1 text-sm">
            Copy this link to share your mix
            <input
              readOnly
              ref={focus}
              value={shared.link}
              onFocus={(event) => event.target.select()}
              className="focus-ring min-h-11 w-full rounded-lg border border-edge bg-land px-3 text-base"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setLast(undefined);
              button.current?.focus();
            }}
            className="chip focus-ring border border-edge"
          >
            Done
          </button>
        </div>
      )}
    </>
  );
}
