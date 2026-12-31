import clsx from 'clsx';
import Image from 'next/image';
import { MASCOT_SIZES, Mascot } from '@/design/brand';
import type { PondState } from './pond-state';

/** Every height here is a percentage of the height of the scene. */
const BED = 10;
const SHALLOWEST = 15;
const DEEPEST = 46;
/** How deep Juno sits in the water when there is enough of it to float. */
const DRAFT = 14;
/** From the pixels of a drawing to the scene: Juno keeps her size, awake or asleep. */
const MASCOT_SCALE = 0.118;

/** One wave, repeated: moving half of the drawing to the side brings it back to the start. */
const WAVE = `M0 6${'q25 -10 50 0t50 0'.repeat(8)}V12H0Z`;

/** What follows the water moves up and down with it. */
const FLOATING = 'absolute transition-[bottom] duration-700 ease-out';

/** The size of each drawing around the pond. */
const PROPS = {
  reeds: [286, 420],
  lily: [361, 240],
  gosling: [257, 240],
  grass: [159, 160],
} as const;

function Prop({ name, className }: { name: keyof typeof PROPS; className: string }) {
  const [width, height] = PROPS[name];
  return (
    <Image
      src={`/art/pond/${name}.webp`}
      alt=""
      width={width}
      height={height}
      draggable={false}
      className={clsx('w-auto max-w-none select-none', className)}
    />
  );
}

function Water({ level, isFar }: { level: number; isFar?: boolean }) {
  return (
    <div
      className={clsx(
        'absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out',
        isFar ? 'bg-pond-far text-pond-far' : 'bg-pond text-pond',
      )}
      style={{ height: `${level}%` }}
    >
      {level > 0 && (
        <svg
          aria-hidden
          viewBox="0 0 800 12"
          preserveAspectRatio="none"
          className={clsx(
            'absolute bottom-full left-0 -mb-px h-2.5 w-[200%] motion-safe:animate-ripple',
            isFar && '[animation-direction:reverse]',
          )}
        >
          <path d={WAVE} fill="currentColor" />
        </svg>
      )}
    </div>
  );
}

function Land({ shape, className }: { shape: string; className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={clsx('absolute inset-0 size-full', className)}
    >
      <path d={shape} fill="currentColor" />
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <div className={clsx('absolute h-4 w-20 rounded-full bg-cloud', className)}>
      <span className="absolute bottom-full left-4 h-4 w-9 rounded-t-full bg-cloud" />
    </div>
  );
}

/**
 * The pond where Juno lives: the money left in the month is the water in it. High water hides the
 * banks of sand, low water uncovers them.
 */
export function Pond({ state, className }: { state: PondState; className?: string }) {
  const isDry = state.level === 0;
  const isFull = state.level >= 0.4;
  const level = isDry ? 0 : SHALLOWEST + state.level * (DEEPEST - SHALLOWEST);
  return (
    <div aria-hidden className={clsx('relative isolate overflow-hidden bg-sky-near', className)}>
      <span className="absolute top-[9%] right-[9%] size-11 rounded-full bg-sun" />
      <Cloud className="top-[20%] left-[8%]" />
      <Cloud className="top-[32%] right-[14%] scale-75" />
      <Land className="text-hill" shape="M0 42C25 32 50 44 100 60V100H0Z" />
      <Land className="text-hill-near" shape="M0 74C35 70 55 44 100 46V100H0Z" />
      <Prop name="grass" className="absolute bottom-[37%] left-[17%] h-[10%]" />
      <Prop name="reeds" className="absolute bottom-[37%] left-[1%] h-[38%]" />
      <Prop name="reeds" className="absolute right-[1%] bottom-[35%] h-[33%] -scale-x-100" />
      <Land
        className="text-sand"
        shape="M0 60H20C32 60 28 88 41 88H61C73 88 70 62 81 62H100V100H0Z"
      />
      <Water level={isDry ? 0 : level + 4} isFar />
      <div
        className={clsx(FLOATING, 'inset-x-0 flex justify-center')}
        style={{
          bottom: `${Math.max(BED - 4, level - DRAFT)}%`,
          height: `${MASCOT_SIZES[state.mood][1] * MASCOT_SCALE}%`,
        }}
      >
        <Mascot
          key={state.mood}
          mood={state.mood}
          priority
          className={clsx(
            'h-full w-auto origin-bottom object-bottom',
            !isDry && 'motion-safe:animate-bob',
          )}
        />
      </div>
      <div
        className={clsx(FLOATING, 'right-[10%] flex h-[17%] gap-2 transition-opacity', {
          'opacity-0': !isFull,
        })}
        style={{ bottom: `${level - 4}%` }}
      >
        <Prop name="gosling" className="h-full motion-safe:animate-bob" />
        <Prop name="gosling" className="h-[84%] self-end motion-safe:animate-bob" />
      </div>
      <Water level={level} />
      {!isDry && (
        <div className={clsx(FLOATING, 'left-[8%] h-[15%]')} style={{ bottom: `${level - 14}%` }}>
          <Prop name="lily" className="h-full" />
        </div>
      )}
    </div>
  );
}
