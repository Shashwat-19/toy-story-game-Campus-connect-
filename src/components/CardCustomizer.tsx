import { useState, type FormEvent } from 'react';
import { CARD_THEMES, THEME_IDS, type ThemeId } from '../data/cardThemes';
import { NAME_ERROR_TEXT, NAME_MAX, normaliseName, validateName } from '../utils/validation';

interface Props {
  name: string;
  theme: ThemeId;
  optIn: boolean;
  onChange: (patch: { name?: string; theme?: ThemeId; optIn?: boolean }) => void;
  onSubmit: (cleanName: string) => void;
  busy?: boolean;
}

export function CardCustomizer({ name, theme, optIn, onChange, onSubmit, busy = false }: Props) {
  const [touched, setTouched] = useState(false);
  const result = validateName(name);
  const length = [...normaliseName(name)].length;
  const showError = touched && !result.ok;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (result.ok && !busy) onSubmit(result.value);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div>
        <div className="mb-1 flex items-baseline justify-between">
          <label htmlFor="card-name" className="font-display text-lg font-medium">
            Your name on the card
          </label>
          <span className={`text-sm ${length > NAME_MAX ? 'text-toyred' : 'text-ink/60'}`} aria-hidden>
            {length}/{NAME_MAX}
          </span>
        </div>
        <input
          id="card-name"
          name="displayName"
          autoFocus
          autoComplete="nickname"
          enterKeyHint="done"
          spellCheck={false}
          value={name}
          onChange={(e) => onChange({ name: e.target.value })}
          onBlur={() => name && setTouched(true)}
          aria-invalid={showError}
          aria-describedby="card-name-error"
          placeholder="e.g. Asha"
          className={`h-16 w-full rounded-2xl border-[3px] bg-white px-4 font-display text-2xl outline-none ${
            showError ? 'border-toyred' : 'border-ink focus:border-sky'
          }`}
        />
        <p id="card-name-error" className="min-h-6 pt-1 text-sm font-semibold text-toyred" role={showError ? 'alert' : undefined}>
          {showError && !result.ok ? NAME_ERROR_TEXT[result.reason] : ''}
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-display text-lg font-medium">Card style</legend>
        <div className="grid grid-cols-3 gap-2">
          {THEME_IDS.map((id) => {
            const t = CARD_THEMES[id];
            const on = id === theme;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ theme: id })}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-[3px] bg-white/90 p-2 text-center font-display text-sm leading-tight font-medium ${
                  on ? 'border-toyred shadow-[0_4px_0_#c9362b]' : 'border-ink shadow-[0_4px_0_#e2cfae]'
                }`}
              >
                <span className="h-6 w-6 rounded-full border-2 border-ink" style={{ background: t.swatch }} aria-hidden />
                {t.label.replace(' Edition', '')}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-2xl border-[3px] border-ink bg-white/90 px-4 py-2">
        <span className="font-display text-base leading-snug font-medium">
          Show my card in the Toy Universe gallery
          <span className="block text-sm font-normal text-ink/70">Only your name and toy are shown.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={optIn}
          onChange={(e) => onChange({ optIn: e.target.checked })}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="relative h-9 w-16 shrink-0 rounded-full border-[3px] border-ink bg-beige transition-colors peer-checked:bg-mint peer-focus-visible:outline-4 peer-focus-visible:outline-sky after:absolute after:top-0.5 after:left-0.5 after:h-6 after:w-6 after:rounded-full after:border-2 after:border-ink after:bg-white after:transition-transform peer-checked:after:translate-x-7"
        />
      </label>

      <button type="submit" className="btn-toy w-full" disabled={busy}>
        Make my card
      </button>
    </form>
  );
}
