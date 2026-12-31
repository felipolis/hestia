'use client';

import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import {
  FieldError,
  Input,
  Label,
  Text,
  TextArea,
  TextField,
  type TextFieldProps,
} from 'react-aria-components';
import { IconButton } from './button';

export const labelClass = 'font-semibold text-[0.95rem]';
export const inputClass = clsx(
  'min-h-13 w-full min-w-0 rounded-control border-2 border-line bg-surface px-4 text-ink',
  'outline-none transition-colors placeholder:text-soft/70 data-[hovered]:border-edge',
  'data-[focused]:border-iris data-[invalid]:border-alarm-ink',
);

export function FieldMessages({ hint }: { hint?: ReactNode }) {
  return (
    <>
      {hint && (
        <Text slot="description" className="text-sm text-soft">
          {hint}
        </Text>
      )}
      <FieldError className="font-medium text-alarm-ink text-sm" />
    </>
  );
}

interface FieldProps extends Omit<TextFieldProps, 'children' | 'className'> {
  label: string;
  hint?: ReactNode;
  placeholder?: string;
  /** More than one line of text. */
  long?: boolean;
  className?: string;
}

export function Field({ label, hint, placeholder, long, className, ...props }: FieldProps) {
  const t = useTranslations('common');
  const isPassword = props.type === 'password';
  const [shown, setShown] = useState(false);
  return (
    <TextField
      {...props}
      type={isPassword && shown ? 'text' : props.type}
      className={clsx('flex flex-col gap-1.5', className)}
    >
      <Label className={labelClass}>{label}</Label>
      {long ? (
        <TextArea placeholder={placeholder} rows={2} className={clsx(inputClass, 'py-3')} />
      ) : (
        <div className="relative">
          <Input placeholder={placeholder} className={clsx(inputClass, isPassword && 'pr-14')} />
          {isPassword && (
            <IconButton
              icon={shown ? faEyeSlash : faEye}
              label={t(shown ? 'hidePassword' : 'showPassword')}
              onPress={() => setShown(!shown)}
              className="absolute top-1 right-1 text-soft data-[hovered]:text-ink"
            />
          )}
        </div>
      )}
      <FieldMessages hint={hint} />
    </TextField>
  );
}
