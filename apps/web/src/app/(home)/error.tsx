'use client';

import { LoadProblem } from '@/features/shell/screen-parts';

export default function HomeErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-10">
      <LoadProblem error={error} onRetry={reset} />
    </div>
  );
}
