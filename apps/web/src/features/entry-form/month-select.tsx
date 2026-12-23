'use client';

import { FORECAST_MONTHS } from '@hestia/contracts';
import { addMonths, type Month, monthOf, monthRange, today } from '@hestia/money';
import { Select } from '@/design/select';
import { useFormat } from '@/i18n/use-format';

const PAST_MONTHS = 24;

export function MonthSelect({
  label,
  name,
  value,
  onChange,
  from,
}: {
  label: string;
  name: string;
  value: Month;
  onChange: (month: Month) => void;
  /** The earliest month to offer; two years back unless told otherwise. */
  from?: Month;
}) {
  const format = useFormat();
  const current = monthOf(today());
  const first = from ?? addMonths(current, -PAST_MONTHS);
  const months = monthRange(first, addMonths(current, FORECAST_MONTHS));
  if (!months.includes(value)) months.unshift(value);
  return (
    <Select
      label={label}
      name={name}
      value={value}
      onChange={onChange}
      options={months.map((month) => ({ value: month, label: format.month(month) }))}
    />
  );
}
