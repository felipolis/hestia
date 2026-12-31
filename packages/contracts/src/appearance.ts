import { z } from 'zod';

/** The illustrated icons a category may wear. The site holds one picture for each. */
export const CATEGORY_ICONS = [
  ...([
    'light',
    'water',
    'internet',
    'phone',
    'home',
    'groceries',
    'restaurant',
    'coffee',
  ] as const),
  ...(['car', 'fuel', 'transit', 'travel', 'health', 'fitness', 'medicine', 'dentist'] as const),
  ...(['games', 'movies', 'music', 'productivity', 'books', 'education', 'clothes'] as const),
  ...(['beauty', 'pets', 'gift', 'kids', 'plants', 'coins', 'work', 'savings'] as const),
  ...(['investments', 'receipt', 'other'] as const),
] as const;

/** The colors a person may give to categories and payment methods, by name. */
export const COLORS = [
  ...([
    'tangerine',
    'honey',
    'moss',
    'teal',
    'sky',
    'iris',
    'grape',
    'rose',
    'clay',
    'slate',
  ] as const),
] as const;

export const categoryIconSchema = z.enum(CATEGORY_ICONS);
export const colorSchema = z.enum(COLORS);

export type CategoryIcon = z.infer<typeof categoryIconSchema>;
export type Color = z.infer<typeof colorSchema>;
