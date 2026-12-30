import { THEME_IDS, THEME_NAMES, type ThemeId } from '../state/mix.ts';
import { ChoiceChips } from './ChoiceChips.tsx';

const CHOICES = THEME_IDS.map((id) => ({
  id,
  label: THEME_NAMES[id],
  // Each dot shows its own theme's color, whichever theme is active.
  icon: (
    <span
      aria-hidden="true"
      className="size-4 rounded-full border border-land"
      style={{ background: `var(--dot-${id})` }}
    />
  ),
}));

export function ThemePicker({ theme, onChoose }: { theme: ThemeId; onChoose: (id: ThemeId) => void }) {
  return (
    <ChoiceChips legend="Theme" name="theme" choices={CHOICES} chosen={theme} onChoose={onChoose} />
  );
}
