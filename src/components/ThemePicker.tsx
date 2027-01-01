import { useTranslation } from 'react-i18next';
import { THEME_IDS, type ThemeId } from '../state/mix.ts';
import { ChoiceChips } from './ChoiceChips.tsx';

/** Each dot shows its own theme's color, whichever theme is active. */
function Dot({ id }: { id: ThemeId }) {
  return (
    <span
      aria-hidden="true"
      className="size-4 rounded-full border border-land"
      style={{ background: `var(--dot-${id})` }}
    />
  );
}

export function ThemePicker({ theme, onChoose }: { theme: ThemeId; onChoose: (id: ThemeId) => void }) {
  const { t } = useTranslation();
  return (
    <ChoiceChips
      legend={t('themes.title')}
      name="theme"
      choices={THEME_IDS.map((id) => ({ id, label: t(`themes.${id}`), icon: <Dot id={id} /> }))}
      chosen={theme}
      onChoose={onChoose}
    />
  );
}
