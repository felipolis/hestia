import { redirect } from 'next/navigation';
import { HomeCurrency } from '@/features/shell/home-currency';
import { Providers } from '@/features/shell/providers';
import { WelcomeFlow } from '@/features/welcome/welcome-flow';
import { titled } from '@/i18n/titled';
import { Preload } from '@/lib/preload';
import { queries } from '@/lib/queries';
import { askFor, findMe } from '@/lib/server-api';

export const generateMetadata = titled('welcome', { robots: { index: false } });

export default async function WelcomePage() {
  const me = await findMe();
  if (!me) redirect('/sign-in');
  if (me.onboarded) redirect('/month');
  return (
    <Providers>
      <Preload queries={[queries.setup(askFor)]}>
        <HomeCurrency>
          <WelcomeFlow name={me.name} />
        </HomeCurrency>
      </Preload>
    </Providers>
  );
}
