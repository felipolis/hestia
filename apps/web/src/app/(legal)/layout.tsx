import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/design/brand';
import { LanguageSwitch } from '@/features/shell/language-switch';
import { hasSession } from '@/lib/server-api';

export default async function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" className="focus-ring rounded-xl text-2xl">
          <Logo />
        </Link>
        <LanguageSwitch
          isSignedIn={await hasSession()}
          className="-mr-3 text-soft hover:text-ink"
        />
      </header>
      <main className="py-12 leading-relaxed [&_h1]:mb-3 [&_h1]:font-semibold [&_h1]:text-5xl [&_h1]:tracking-tight [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:font-semibold [&_h2]:text-2xl [&_li]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </main>
    </div>
  );
}
