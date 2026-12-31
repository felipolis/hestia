import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { MascotEgg, type Mood } from '@/design/brand';
import { useProblemText } from '@/lib/use-problem-text';

export function ScreenTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pt-2 pb-6">
      <h1 className="font-semibold text-4xl tracking-tight sm:text-5xl">{children}</h1>
      {aside}
    </header>
  );
}

/** What a list says while there is nothing in it. */
export function EmptyState({
  mood,
  title,
  children,
  action,
}: {
  mood: Mood;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-10 text-center">
      <MascotEgg mood={mood} className="mb-1 h-44" />
      <h2 className="font-semibold text-2xl">{title}</h2>
      <p className="max-w-sm text-soft">{children}</p>
      {action}
    </div>
  );
}

/** Shown in the place of what could not be read. */
export function LoadProblem({ onRetry, error }: { onRetry: () => void; error: unknown }) {
  const t = useTranslations();
  const describe = useProblemText();
  return (
    <EmptyState
      mood="worried"
      title={t('problems.title')}
      action={
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring min-h-12 rounded-control bg-beak px-5 font-display font-semibold text-coal"
        >
          {t('common.tryAgain')}
        </button>
      }
    >
      {describe(error)}
    </EmptyState>
  );
}
