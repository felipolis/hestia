import type { ReactNode } from 'react';

export function EntranceTitle({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="mb-7">
      <h1 className="font-extrabold text-4xl tracking-tight">{title}</h1>
      <p className="mt-2 text-lg text-soft">{children}</p>
    </header>
  );
}

export const linkClass =
  'focus-ring rounded-md font-semibold text-ink underline decoration-2 decoration-ember underline-offset-4';

/** Goes to the app with a whole new page: nothing read before signing in stays around. */
export function enterHome() {
  window.location.assign('/month');
}
