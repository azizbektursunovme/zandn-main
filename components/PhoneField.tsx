'use client';

import { useState } from 'react';

/** +998 stays fixed; the rest is grouped as 90 123 45 67. Pasted full numbers lose their 998. Extra digits stay visible, so the form can point at them. */
export const maskPhone = (raw: string) => {
  let d = raw.replace(/\D/g, '');
  if (d.length > 9 && d.startsWith('998')) d = d.slice(3);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7)].filter(Boolean).join(' ');
};

export function PhoneField({ label, error, initial = '' }: { label: string; error?: string; initial?: string }) {
  const [value, setValue] = useState(initial);
  // Grouped only while typing at the end: a correction in the middle would otherwise move the caret and change the number.
  const type = (el: HTMLInputElement) => setValue(el.selectionStart === el.value.length ? maskPhone(el.value) : el.value);
  return (
    <label className="field">
      <span>{label}</span>
      <span className="phone" data-invalid={error ? '' : undefined}>
        <b>+998</b>
        <input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="90 123 45 67" value={value} aria-invalid={!!error} onChange={(e) => type(e.target)} onBlur={() => setValue(maskPhone)} />
      </span>
      {error && <em className="field__error" role="alert">{error}</em>}
    </label>
  );
}
