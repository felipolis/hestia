import clsx from 'clsx';

const looks = {
  /** The one thing to do here. */
  primary: 'bg-ember text-coal shadow-[0_3px_0_#c23a1c] data-[hovered]:bg-[#ff6849]',
  secondary: 'bg-sunken text-ink data-[hovered]:bg-line',
  quiet: 'text-ink data-[hovered]:bg-sunken',
  danger: 'bg-sunken text-ember-ink data-[hovered]:bg-line',
};
const sizes = {
  small: 'min-h-10 rounded-xl px-3.5 text-sm',
  medium: 'min-h-12 rounded-control px-5 text-base',
  large: 'min-h-14 rounded-[1.25rem] px-7 text-lg',
};

export type ButtonLook = keyof typeof looks;
export type ButtonSize = keyof typeof sizes;

export function buttonClass(look: ButtonLook = 'primary', size: ButtonSize = 'medium') {
  return clsx(
    'focus-ring inline-flex select-none items-center justify-center gap-2.5 font-display font-semibold',
    'transition-[background-color,transform,box-shadow] duration-150',
    'data-[pressed]:translate-y-0.5 data-[disabled]:cursor-default data-[disabled]:opacity-45',
    look === 'primary' && 'data-[pressed]:shadow-none',
    looks[look],
    sizes[size],
  );
}
