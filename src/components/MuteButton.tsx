interface Props {
  /** Stays the same when pressed: screen readers announce the pressed state themselves. */
  label: string;
  muted: boolean;
  onToggle: () => void;
}

export function MuteButton({ label, muted, onToggle }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={muted}
      title={label}
      onClick={onToggle}
      className={`focus-ring grid size-11 shrink-0 place-items-center rounded-full border ${
        muted ? 'border-accent bg-accent text-night' : 'border-line text-ink hover:bg-white/10'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M11 5 6 9H3v6h3l5 4Z" />
        {muted ? <path d="m16 9 6 6m0-6-6 6" /> : <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />}
      </svg>
    </button>
  );
}
