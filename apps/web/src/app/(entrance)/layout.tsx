import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Logo } from '@/design/brand';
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
      <div aria-hidden className="relative hidden lg:block">
        <Image
          src="/art/pond.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 100vw, 1px"
          className="object-cover object-[47%_100%]"
        />
      </div>
    </div>
  );
}
