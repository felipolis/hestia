import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Logo, Mascot } from '@/design/brand';
import { LanguageSwitch } from '@/features/shell/language-switch';
import { findMe } from '@/lib/server-api';

export default async function EntranceLayout({ children }: { children: ReactNode }) {
  if (await findMe()) redirect('/month');
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="focus-ring rounded-xl text-2xl">
            <Logo />
          </Link>
          <LanguageSwitch className="-mr-3 text-soft hover:text-ink" />
        </header>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {children}
        </div>
      </main>
      {/* The door of the house: an arch with the light on. */}
      <div aria-hidden className="hidden items-end justify-center overflow-hidden bg-night lg:flex">
        <div className="flex h-[86%] w-[78%] items-end justify-center rounded-t-full bg-rose px-[9%]">
          <div className="flex h-[88%] w-full items-end justify-center rounded-t-full bg-honey px-[10%]">
            <div className="flex h-[86%] w-full items-end justify-center rounded-t-full bg-butter">
              <Mascot mood="hello" priority className="h-[72%] w-auto" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
