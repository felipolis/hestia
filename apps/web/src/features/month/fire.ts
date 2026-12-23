import { fireStrength, type MonthBalance } from '@hestia/money';
import type { Mood } from '@/design/brand';
import type { Messages } from '@/i18n/messages';

export interface Fire {
  mood: Mood;
  /** From 0 to 1: how much of what the person has this month will still be there. */
  strength: number;
  message: keyof Messages['fire'];
}

/** A month that is over: nothing to warn about, only to tell. */
function lookBack({ income, expense, expectedBalance }: MonthBalance, strength: number): Fire {
  if (income === 0 && expense === 0) {
    return { mood: 'sleeping', strength, message: 'pastEmpty' };
  }
  return expectedBalance < 0
    ? { mood: 'worried', strength, message: 'pastRed' }
    : { mood: 'calm', strength, message: 'pastBlack' };
}

/** What the mascot feels about the month. */
export function readFire(balance: MonthBalance, isPast = false): Fire {
  const strength = fireStrength(balance);
  if (isPast) return lookBack(balance, strength);
  if (balance.income === 0 && balance.expense === 0) {
    return { mood: 'hello', strength, message: 'empty' };
  }
  if (balance.expectedBalance < 0) {
    return { mood: 'sleeping', strength, message: 'out' };
  }
  if (strength < 0.1) {
    return { mood: 'worried', strength, message: 'embers' };
  }
  if (strength < 0.4) {
    return { mood: 'calm', strength, message: 'low' };
  }
  return { mood: 'ecstatic', strength, message: 'high' };
}
