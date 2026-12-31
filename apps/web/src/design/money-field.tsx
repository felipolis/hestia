'use client';

import { type Cents, MAX_CENTS } from '@juno/money';
import clsx from 'clsx';
import { useLayoutEffect, useRef, useState } from 'react';
import { Input, Label, TextField } from 'react-aria-components';
import { useFormat } from '@/i18n/use-format';
import { FieldMessages, inputClass, labelClass } from './field';

function moveCaretToEnd(input: HTMLInputElement): void {
  input.setSelectionRange(input.value.length, input.value.length);
}

/** Money typed as on a card machine: the digits come in from the right, cents first. */
export function MoneyField({
  label,
  name,
  value,
  onChange,
  hint,
  negative = false,
  big = false,
  autoFocus,
}: {
  label: string;
  name: string;
  value: Cents;
  onChange: (cents: Cents) => void;
  hint?: string;
  /** A balance may be below zero; the price of something may not. */
  negative?: boolean;
  big?: boolean;
  autoFocus?: boolean;
}) {
  // Zero has no sign to keep, so a minus typed before the digits waits here for them.
  const [startsNegative, setStartsNegative] = useState(false);
  const format = useFormat();
  const shown = format.amount(value || (startsNegative ? -0 : 0));
  const input = useRef<HTMLInputElement>(null);
  // The digits only make sense from the right, so the caret goes back there after each one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it answers to what is shown
  useLayoutEffect(() => {
    if (input.current && input.current === document.activeElement) moveCaretToEnd(input.current);
  }, [shown]);
  const change = (text: string) => {
    const cents = Math.min(Number(text.replace(/\D/g, '')), MAX_CENTS);
    const erasing = value === 0 && text.length < shown.length;
    // A second minus takes the first one back.
    const below = negative && !erasing && text.split('-').length % 2 === 0;
    setStartsNegative(below);
    onChange(below && cents ? -cents : cents);
  };
  return (
    <TextField
      name={name}
      value={shown}
      onChange={change}
      inputMode={negative ? 'text' : 'numeric'}
      autoComplete="off"
      autoFocus={autoFocus}
      className="flex flex-col gap-1.5"
    >
      <Label className={labelClass}>{label}</Label>
      <div className="relative">
        <span
          aria-hidden
          className={clsx(
            'absolute top-1/2 left-4 -translate-y-1/2 text-soft',
            big && 'font-display font-semibold text-xl',
          )}
        >
          {format.symbol}
        </span>
        <Input
          ref={input}
          onFocus={({ currentTarget }) => {
            moveCaretToEnd(currentTarget);
            // A click puts the caret under the pointer right after the focus.
            requestAnimationFrame(() => moveCaretToEnd(currentTarget));
          }}
          onKeyDown={({ currentTarget }) => {
            const { selectionStart, selectionEnd } = currentTarget;
            if (selectionStart === selectionEnd) moveCaretToEnd(currentTarget);
          }}
          className={clsx(
            inputClass,
            big ? 'min-h-18 font-semibold font-display text-4xl' : 'font-semibold',
            // “US$” takes more room than “R$”.
            format.symbol.length > 2 ? (big ? 'pl-17' : 'pl-13') : big ? 'pl-14' : 'pl-11',
          )}
        />
      </div>
      <FieldMessages hint={hint} />
    </TextField>
  );
}
