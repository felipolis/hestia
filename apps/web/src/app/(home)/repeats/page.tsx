import { RepeatsScreen } from '@/features/repeats/repeats-screen';
import { titled } from '@/i18n/titled';
import { Preload } from '@/lib/preload';
import { queries } from '@/lib/queries';
import { askFor } from '@/lib/server-api';

export const generateMetadata = titled('repeats');

export default function RepeatsPage() {
  return (
    <Preload queries={[queries.series(askFor)]}>
      <RepeatsScreen />
    </Preload>
  );
}
