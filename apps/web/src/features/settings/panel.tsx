import type { ReactNode } from 'react';

export function Panel({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-5 rounded-card bg-surface p-5 sm:p-7"
    >
      <header>
        <h2 id={`${id}-title`} className="font-semibold text-2xl">
          {title}
        </h2>
        {description && <p className="mt-1 text-soft">{description}</p>}
      </header>
      {children}
    </section>
  );
}

/** One thing that may be changed: what it is on the left, the button on the right. */
export function SettingRow({
  title,
  detail,
  children,
}: {
  title: string;
  detail: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-sunken border-t-2 pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="min-w-0 flex-1 basis-56">
        <h3 className="font-semibold text-lg">{title}</h3>
        <div className="text-soft">{detail}</div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}
