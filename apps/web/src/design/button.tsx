'use client';

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  Tooltip,
  TooltipTrigger,
} from 'react-aria-components';
import { type ButtonLook, type ButtonSize, buttonClass } from './button-class';

interface ButtonProps extends Omit<AriaButtonProps, 'children' | 'className'> {
  look?: ButtonLook;
  size?: ButtonSize;
  icon?: IconDefinition;
  className?: string;
  children: ReactNode;
}

export function Button({ look, size, icon, className, children, ...props }: ButtonProps) {
  return (
    <AriaButton {...props} className={clsx(buttonClass(look, size), className)}>
      {({ isPending }) => (
        <>
          {icon && <FontAwesomeIcon icon={icon} className="text-[0.95em]" />}
          <span className={clsx(isPending && 'animate-pulse')}>{children}</span>
        </>
      )}
    </AriaButton>
  );
}

interface IconButtonProps extends Omit<AriaButtonProps, 'children' | 'className'> {
  icon: IconDefinition;
  label: string;
  className?: string;
}

/** Only a symbol, so its name shows up under the pointer. */
export function IconButton({ icon, label, className, ...props }: IconButtonProps) {
  return (
    <TooltipTrigger delay={400}>
      <AriaButton
        {...props}
        aria-label={label}
        className={clsx(
          'focus-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors',
          'data-[disabled]:cursor-default data-[disabled]:opacity-30',
          className ?? 'text-soft data-[hovered]:bg-sunken data-[hovered]:text-ink',
        )}
      >
        <FontAwesomeIcon icon={icon} />
      </AriaButton>
      <Tooltip
        offset={6}
        className="rounded-lg bg-coal px-2.5 py-1.5 font-medium text-moonlight text-sm shadow-float"
      >
        {label}
      </Tooltip>
    </TooltipTrigger>
  );
}
