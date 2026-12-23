import { monthOf, today } from '@hestia/money';
import { CardsScreen } from '@/features/cards/cards-screen';
import { titled } from '@/i18n/titled';
import { Preload } from '@/lib/preload';
import { queries } from '@/lib/queries';
import { askFor } from '@/lib/server-api';

export const generateMetadata = titled('cards');

export default function CardsPage() {
  const month = monthOf(today());
  return (
    <Preload queries={[queries.month(month, askFor)]}>
      <CardsScreen month={month} />
    </Preload>
  );
}
