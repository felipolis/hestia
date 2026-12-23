'use client';

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import {
  Checkbox as AriaCheckbox,
  Switch as AriaSwitch,
  Label,
  Radio,
  RadioGroup,
} from 'react-aria-components';
import { labelClass } from './field';

interface Choice<Value extends string> {
  value: Value;
  label: string;
  icon?: IconDefinition;
}

/** One of a few, side by side. */
export function Segmented<Value extends string>({
  label,
  hideLabel,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  hideLabel?: boolean;
  options: readonly Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}) {
  return (
    <RadioGroup
      value={value}
      onChange={(next) => onChange(next as Value)}
      orientation="horizontal"
      className={clsx('flex min-w-0 flex-col gap-1.5', className)}
      {...(hideLabel && { 'aria-label': label })}
    >
      {!hideLabel && <Label className={labelClass}>{label}</Label>}
      <div className="relative flex gap-1 overflow-x-auto rounded-control bg-sunken p-1 [scrollbar-width:none]">
        {options.map((option) => (
          <Radio
            key={option.value}
            value={option.value}
            className={clsx(
              'focus-ring flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-1.5 sm:px-2.5',
              'font-semibold text-[0.8125rem] text-soft sm:text-sm transition-colors data-[hovered]:text-ink',
              'data-[selected]:bg-surface data-[selected]:text-ink data-[selected]:shadow-lift',
            )}
          >
            {option.icon && (
              <FontAwesomeIcon icon={option.icon} className="text-xs max-sm:hidden" />
            )}
            {option.label}
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}

/** One of many, each with its own picture or color. */
export function ChoiceChips({
  label,
  value,
  onChange,
  options,
  children,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  options: readonly { value: string; label: string; adornment: ReactNode }[];
  children?: ReactNode;
}) {
  return (
    <RadioGroup
      value={value ?? ''}
      onChange={(next) => onChange(next || null)}
      orientation="horizontal"
      className="flex flex-col gap-2"
    >
      <Label className={labelClass}>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Radio
            key={option.value}
            value={option.value}
            className={clsx(
              'focus-ring flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-surface py-1 pr-4 pl-1.5',
              'font-medium text-sm transition-colors data-[hovered]:border-edge',
              'data-[selected]:border-ink data-[selected]:bg-ink data-[selected]:text-paper',
            )}
          >
            {option.adornment}
            {option.label}
          </Radio>
        ))}
        {children}
      </div>
    </RadioGroup>
  );
}

export function Checkbox({
  name,
  isSelected,
  onChange,
  children,
}: {
  name?: string;
  isSelected: boolean;
  onChange: (selected: boolean) => void;
  children: ReactNode;
}) {
  return (
    <AriaCheckbox
      name={name}
      isSelected={isSelected}
      onChange={onChange}
      className="group flex items-start gap-3 text-[0.95rem]"
    >
      <span
        className={clsx(
          'mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 border-edge bg-surface text-transparent text-xs transition-colors',
          'group-data-[focus-visible]:outline-3 group-data-[focus-visible]:outline-iris group-data-[focus-visible]:outline-offset-2',
          'group-data-[selected]:border-teal group-data-[selected]:bg-teal group-data-[selected]:text-coal',
        )}
      >
        <FontAwesomeIcon icon={faCheck} />
      </span>
      <span>{children}</span>
    </AriaCheckbox>
  );
}

export function Switch({
  isSelected,
  onChange,
  children,
}: {
  isSelected: boolean;
  onChange: (selected: boolean) => void;
  children: ReactNode;
}) {
  return (
    <AriaSwitch
      isSelected={isSelected}
      onChange={onChange}
      className="group flex min-h-11 items-center justify-between gap-4 font-medium"
    >
      <span>{children}</span>
      <span
        className={clsx(
          'flex h-8 w-14 shrink-0 items-center rounded-full bg-edge p-1 transition-colors',
          'group-data-[focus-visible]:outline-3 group-data-[focus-visible]:outline-iris group-data-[focus-visible]:outline-offset-2',
          'group-data-[selected]:bg-teal',
        )}
      >
        <span className="size-6 rounded-full bg-white transition-transform group-data-[selected]:translate-x-6" />
      </span>
    </AriaSwitch>
  );
}
