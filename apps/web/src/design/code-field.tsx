'use client';

import clsx from 'clsx';
import { FieldError, Input, Label, TextField } from 'react-aria-components';

const POSITIONS = [0, 1, 2, 3, 4, 5];

/** Six boxes over one real field, so pasting and the phone's own suggestion both work. */
export function CodeField({
  label,
  value,
  onChange,
  onComplete,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
}) {
  const change = (text: string) => {
    const code = text.replace(/\D/g, '').slice(0, 6);
    onChange(code);
    if (code.length === 6 && code !== value) onComplete?.(code);
  };
  return (
    <TextField
      name="code"
      value={value}
      onChange={change}
      inputMode="numeric"
      autoComplete="one-time-code"
      className="group flex flex-col gap-2"
    >
      <Label className="font-semibold text-[0.95rem]">{label}</Label>
      <div className="relative">
        <Input autoFocus className="absolute inset-0 z-10 w-full cursor-text opacity-0" />
        <div aria-hidden className="grid grid-cols-6 gap-2">
          {POSITIONS.map((position) => (
            <span
              key={position}
              className={clsx(
                'grid aspect-[4/5] max-h-18 w-full place-items-center rounded-egg border-2 bg-surface pt-1.5',
                'font-semibold font-display text-2xl',
                position === Math.min(value.length, 5)
                  ? 'border-line group-focus-within:border-iris'
                  : 'border-line',
                value[position] && 'border-transparent bg-shell text-coal',
              )}
            >
              {value[position]}
            </span>
          ))}
        </div>
      </div>
      <FieldError className="font-medium text-alarm-ink text-sm" />
    </TextField>
  );
}
