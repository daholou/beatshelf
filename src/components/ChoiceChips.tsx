import type { ReactNode } from 'react';

interface Choice<Id> {
  id: Id;
  label: string;
  icon?: ReactNode;
}

interface Props<Id> {
  legend: string;
  /** Must be unique on the page. */
  name: string;
  choices: readonly Choice<Id>[];
  chosen: Id;
  disabled?: boolean;
  onChoose: (id: Id) => void;
}

/** A row of choices, of which one is active. Tab reaches the row, and the arrow keys choose. */
export function ChoiceChips<Id extends string | number>(props: Props<Id>) {
  const { legend, name, choices, chosen, disabled, onChoose } = props;
  return (
    <fieldset disabled={disabled} className="group">
      <legend>
        <h2 className="text-xl">{legend}</h2>
      </legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {choices.map(({ id, label, icon }) => (
          <label
            key={id}
            className={`chip relative flex items-center gap-2 outline-offset-3 outline-ink group-disabled:cursor-default group-disabled:opacity-60 has-focus-visible:outline-3 ${
              id === chosen ? 'chip-on' : ''
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={id === chosen}
              onChange={() => onChoose(id)}
              className="absolute inset-0 cursor-[inherit] appearance-none outline-none"
            />
            {icon}
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
