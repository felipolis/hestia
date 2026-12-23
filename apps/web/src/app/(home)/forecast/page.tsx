import { addMonths, monthOf, today } from '@hestia/money';
import { ForecastScreen } from '@/features/forecast/forecast-screen';
import { titled } from '@/i18n/titled';
import { Preload } from '@/lib/preload';
import { queries } from '@/lib/queries';
import { askFor } from '@/lib/server-api';

export const generateMetadata = titled('forecast');

const MONTHS_AHEAD = 11;

export default function ForecastPage() {
  const from = monthOf(today());
  const to = addMonths(from, MONTHS_AHEAD);
  return (
    <Preload queries={[queries.forecast(from, to, askFor)]}>
      <ForecastScreen from={from} to={to} />
    </Preload>
  );
}
