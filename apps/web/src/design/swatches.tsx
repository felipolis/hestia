import type { CategoryIcon, Color } from '@hestia/contracts';
import clsx from 'clsx';
import Image from 'next/image';

export const colorValue = (color: Color) => `var(--color-${color})`;

const sizes = {
  small: { tile: 'size-8 rounded-[0.6rem]', picture: 22 },
  medium: { tile: 'size-11 rounded-[0.9rem]', picture: 32 },
  large: { tile: 'size-16 rounded-[1.25rem]', picture: 46 },
};

/** The illustrated tile of a category, on a pale shade of its color. */
export function CategoryTile({
  icon,
  color,
  size = 'medium',
}: {
  icon: CategoryIcon;
  color: Color;
  size?: keyof typeof sizes;
}) {
  const { tile, picture } = sizes[size];
  return (
    <span
      aria-hidden
      className={clsx('grid shrink-0 place-items-center', tile)}
      style={{ background: `color-mix(in oklab, ${colorValue(color)} 30%, #fffaf0)` }}
    >
      <Image
        src={`/art/categories/${icon}.webp`}
        alt=""
        width={picture}
        height={picture}
        draggable={false}
      />
    </span>
  );
}

export function ColorDot({ color, className }: { color: Color; className?: string }) {
  return (
    <span
      aria-hidden
      className={clsx('inline-block shrink-0 rounded-full', className ?? 'size-3')}
      style={{ background: colorValue(color) }}
    />
  );
}
