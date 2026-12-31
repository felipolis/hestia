import { type MonthBalance, waterLevel } from '@juno/money';
import type { Mood } from '@/design/brand';
import type { Messages } from '@/i18n/messages';

export interface PondState {
  mood: Mood;
  /** From 0 to 1: how much of what the person has this month will still be there. */
  level: number;
  message: keyof Messages['pond'];
}

/** A month that is over: nothing to warn about, only to tell. */
function lookBack({ income, expense, expectedBalance }: MonthBalance, level: number): PondState {
  if (income === 0 && expense === 0) {
    return { mood: 'sleeping', level, message: 'pastEmpty' };
  }
  return expectedBalance < 0
    ? { mood: 'worried', level, message: 'pastRed' }
    : { mood: 'calm', level, message: 'pastBlack' };
}

/** How the pond is this month, and what Juno feels about it. */
export function readPond(balance: MonthBalance, isPast = false): PondState {
  const level = waterLevel(balance);
  if (isPast) return lookBack(balance, level);
  if (balance.income === 0 && balance.expense === 0) {
    return { mood: 'hello', level, message: 'empty' };
  }
  if (balance.expectedBalance < 0) {
    return { mood: 'honking', level, message: 'dry' };
  }
  if (level < 0.1) {
    return { mood: 'worried', level, message: 'shallow' };
  }
  if (level < 0.4) {
    return { mood: 'calm', level, message: 'steady' };
  }
  return { mood: 'proud', level, message: 'full' };
}
