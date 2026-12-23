'use client';

import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { COLORS, type Color } from '@hestia/contracts';
import { useTranslations } from 'next-intl';
import { Label, Radio, RadioGroup } from 'react-aria-components';
import { labelClass } from './field';
import { colorValue } from './swatches';

export function ColorChoice({
  value,
  onChange,
}: {
  value: Color;
  onChange: (color: Color) => void;
}) {
  const t = useTranslations();
  return (
    <RadioGroup
      value={value}
      onChange={(color) => onChange(color as Color)}
      orientation="horizontal"
      className="flex flex-col gap-2"
    >
      <Label className={labelClass}>{t('common.color')}</Label>
      <div className="grid w-fit grid-cols-5 gap-2 sm:gap-3">
        {COLORS.map((color) => (
          <Radio
            key={color}
            value={color}
            aria-label={t(`colors.${color}`)}
            className="focus-ring group grid size-11 place-items-center rounded-full text-coal"
            style={{ background: colorValue(color) }}
          >
            <FontAwesomeIcon
              icon={faCheck}
              className="rounded-full bg-white p-1.5 text-xs opacity-0 group-data-[selected]:opacity-100"
            />
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}
