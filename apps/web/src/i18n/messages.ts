import type { Locale } from '@hestia/contracts';
import { en } from './messages/en';
import { ptBR } from './messages/pt-br';

/** The same keys, with other words. */
type Translated<Tree> = {
  readonly [Key in keyof Tree]: Tree[Key] extends string ? string : Translated<Tree[Key]>;
};
export type Messages = Translated<typeof en>;

export const MESSAGES: Record<Locale, Messages> = { en, 'pt-BR': ptBR };
