import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import clsx from 'clsx';
import Image from 'next/image';

/** The golden egg: something is done, paid or reached. */
export function GoldenEgg({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'grid place-items-center rounded-egg bg-honey pt-0.5 text-coal text-xs',
        'shadow-[inset_-3px_-4px_0_#f0a01f]',
        className,
      )}
    >
      <FontAwesomeIcon icon={faCheck} />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <Image src="/art/logo.webp" alt="" width={203} height={240} className="h-[1.5em] w-auto" />
      <span className="font-semibold font-display tracking-tight">juno</span>
    </span>
  );
}

/** The size of each drawing of the mascot. */
export const MASCOT_SIZES = {
  hello: [413, 486],
  proud: [479, 495],
  calm: [336, 479],
  worried: [343, 492],
  honking: [501, 468],
  sleeping: [421, 347],
  searching: [695, 560],
  guarding: [375, 515],
  nesting: [465, 445],
} as const;
export type Mood = keyof typeof MASCOT_SIZES;

/** The mascot: Juno, the goose who watches over the money. Geese once kept guard in Rome. */
export function Mascot({
  mood,
  alt = '',
  className,
  priority = false,
}: {
  mood: Mood;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const [width, height] = MASCOT_SIZES[mood];
  return (
    <Image
      src={`/art/mascot/${mood}.webp`}
      alt={alt}
      width={width}
      height={height}
      sizes="(min-width: 1024px) 480px, 320px"
      priority={priority}
      draggable={false}
      className={clsx('select-none object-contain', className)}
    />
  );
}

/** Juno in front of an egg: she is white, so she always needs a color behind her. */
export function MascotEgg({
  mood,
  color = 'bg-sky-far',
  className,
  priority = false,
}: {
  mood: Mood;
  color?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={clsx(
        'grid aspect-5/6 shrink-0 place-items-center rounded-egg transition-colors duration-500',
        color,
        className,
      )}
    >
      <Mascot
        key={mood}
        mood={mood}
        priority={priority}
        className="mt-[4%] h-[70%] w-[80%] animate-rise"
      />
    </div>
  );
}
