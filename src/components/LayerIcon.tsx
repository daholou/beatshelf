import type { LayerId } from '../state/mix.ts';

const PATHS: Record<LayerId, string> = {
  rain: 'M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1A4.5 4.5 0 0 1 17 15M8 18l-1 3m5-3-1 3m5-3-1 3',
  brown: 'M3 8q2.25-3 4.5 0t4.5 0 4.5 0 4.5 0M3 13q2.25-3 4.5 0t4.5 0 4.5 0 4.5 0M3 18q2.25-3 4.5 0t4.5 0 4.5 0 4.5 0',
  wind: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2',
  crackle: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-9Z',
  drone: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  ocean: 'M2 17c5 0 5-11 12-11 4 0 6 3 6 5-2-1.5-5-1-5 2 0 2.5 3 4 7 4M2 21h20',
  crickets: 'M4 16c0-2 4-4 8-4h4a3 3 0 0 1 0 6H8c-2 0-4-1-4-2ZM12 12 8 5 3 20M11 18l-1 3m5-3 1 3M18 12c0-4 1-6 4-7',
  train: 'M8 3h8a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2ZM6 10h12M9 13.5h.01M15 13.5h.01M8 17l-3 4m11-4 3 4',
  palm: 'M11 21c2-4 2.5-8 1.5-12M12.5 9C10 5 6 5 3 8M12.5 9C9 8 6 11 6 15M12.5 9C15 5 19 5 21 8M12.5 9c4-1 6 2 6 6M12.5 9c0-3 1-5 3-6',
};

export function LayerIcon({ id }: { id: LayerId }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0 fill-none stroke-current stroke-2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[id]} />
    </svg>
  );
}
