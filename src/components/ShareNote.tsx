import { useTranslation } from 'react-i18next';
import type { ShareNotice } from './useShare.ts';

/** Moves to the link once it appears, selected and ready to copy. */
const focus = (input: HTMLInputElement | null) => input?.focus();

/** Just above the bar and over the page, so that nothing moves when it appears. */
export function ShareNote({ notice, onDone }: { notice: ShareNotice | undefined; onDone: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-full z-20 mx-auto flex max-w-2xl justify-end px-4 pb-3 wide:max-w-6xl wide:px-8">
      {/* Always there, so that screen readers notice its text. */}
      <output className={notice?.copied ? 'rounded-lg border border-edge bg-bar px-3 py-2 shadow-lg' : ''}>
        {notice?.copied && t('share.copied')}
      </output>
      {notice && !notice.copied && (
        <div className="pointer-events-auto flex w-full items-end gap-3 rounded-xl border border-edge bg-bar p-3 shadow-lg">
          <label className="grid min-w-0 flex-1 gap-1 text-sm">
            {t('share.copyByHand')}
            <input
              readOnly
              ref={focus}
              value={notice.link}
              onFocus={(event) => event.target.select()}
              className="focus-ring min-h-11 w-full rounded-lg border border-edge bg-land px-3 text-base"
            />
          </label>
          <button type="button" onClick={onDone} className="chip focus-ring border border-edge">
            {t('share.done')}
          </button>
        </div>
      )}
    </div>
  );
}
