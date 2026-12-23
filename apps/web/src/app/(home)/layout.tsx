import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { EntryDialogProvider } from '@/features/entry-form/entry-dialog';
import { HomeCurrency } from '@/features/shell/home-currency';
import { BottomBar, SideBar } from '@/features/shell/navigation';
import { Providers } from '@/features/shell/providers';
import { Preload } from '@/lib/preload';
import { queries } from '@/lib/queries';
import { askFor, requireMe } from '@/lib/server-api';

export const metadata: Metadata = { robots: { index: false } };

export default async function HomeLayout({ children }: { children: ReactNode }) {
  await requireMe();
  return (
    <Providers>
      <Preload queries={[queries.me(askFor), queries.setup(askFor)]}>
        <HomeCurrency>
          <EntryDialogProvider>
            <div className="mx-auto flex max-w-[92rem]">
              <SideBar />
              <main className="min-w-0 flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-44 sm:px-6 lg:px-8 lg:py-7">
                {children}
              </main>
            </div>
            <BottomBar />
          </EntryDialogProvider>
        </HomeCurrency>
      </Preload>
    </Providers>
  );
}
