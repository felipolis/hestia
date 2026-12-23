import clsx from 'clsx';
import Image from 'next/image';

/** The hearth of the logo: an arch with a flame inside. */
export function HearthMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 34" aria-hidden className={className}>
      <path d="M0 16a16 16 0 0 1 32 0v14a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4Z" fill="#ff5533" />
      <path d="M7 20a9 9 0 0 1 18 0v9H7Z" fill="#2e0f33" />
      <path
        d="M16 13.5c3.4 4 5 6.700 5 9.600a5 5 0 0 1-10 0c0-2.900 1.600-5.600 5-9.600Z"
        fill="#ffb52e"
      />
      <path
        d="M16 20c1.700 2 2.400 3.200 2.400 4.600a2.400 2.400 0 0 1-4.800 0c0-1.400.7-2.600 2.400-4.600Z"
        fill="#fff0b8"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <HearthMark className="h-[1.35em] w-auto" />
      <span className="font-display font-extrabold tracking-tight">hestia</span>
    </span>
  );
}

/** The size of each drawing of the mascot. */
const MOODS = {
  hello: [879, 1100],
  ecstatic: [562, 746],
  calm: [443, 684],
  worried: [476, 656],
  sleeping: [539, 642],
  searching: [569, 670],
  guarding: [441, 694],
} as const;
export type Mood = keyof typeof MOODS;

/** The mascot: Brasa, the hearth who keeps the house. Its fire is the money left in the month. */
export function Mascot({
  mood,
  alt = '',
  className,
  priority,
}: {
  mood: Mood;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const [width, height] = MOODS[mood];
  return (
    <Image
      src={`/art/mascot/${mood}.webp`}
      alt={alt}
      width={width}
      height={height}
      sizes="(min-width: 1024px) 360px, 240px"
      priority={priority}
      draggable={false}
      className={clsx('select-none object-contain', className)}
    />
  );
}
