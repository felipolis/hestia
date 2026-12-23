'use client';

import { faCheck, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import clsx from 'clsx';
import {
  Select as AriaSelect,
  Button,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  SelectValue,
} from 'react-aria-components';
import { FieldMessages, inputClass, labelClass } from './field';

export interface Option {
  value: string;
  label: string;
}

/** Opens a long list at the option already chosen, not at the top of it. */
function showChosen(list: HTMLDivElement | null): void {
  const chosen = list?.querySelector('[aria-selected=true]');
  if (!list || !chosen) return;
  const [box, row] = [list.getBoundingClientRect(), chosen.getBoundingClientRect()];
  list.scrollTop += row.top - box.top - (box.height - row.height) / 2;
}

export function Select({
  label,
  name,
  options,
  value,
  onChange,
  hint,
}: {
  label: string;
  name?: string;
  options: readonly Option[];
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <AriaSelect
      name={name}
      value={value}
      onChange={(key) => onChange(String(key))}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <Label className={labelClass}>{label}</Label>
      <Button
        className={clsx(inputClass, 'focus-ring flex items-center justify-between gap-3 text-left')}
      >
        <SelectValue className="truncate" />
        <FontAwesomeIcon icon={faChevronDown} className="text-soft text-xs" />
      </Button>
      <FieldMessages hint={hint} />
      <Popover className="w-(--trigger-width) min-w-48 overflow-hidden rounded-control border-2 border-line bg-surface p-1.5 shadow-float data-[entering]:animate-fade">
        <ListBox ref={showChosen} className="max-h-72 overflow-auto outline-none">
          {options.map((option) => (
            <ListBoxItem
              key={option.value}
              id={option.value}
              textValue={option.label}
              className="group flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 outline-none data-[focused]:bg-sunken data-[selected]:font-semibold"
            >
              {option.label}
              <FontAwesomeIcon
                icon={faCheck}
                className="text-teal text-xs opacity-0 group-data-[selected]:opacity-100"
              />
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
