'use client';

import { LoadProblem } from '@/features/shell/screen-parts';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <LoadProblem error={error} onRetry={reset} />
    </main>
  );
}
