import { addMonths, dateIn, type Month, monthOf } from './month.js';

export interface CardCycle {
  closingDay: number;
  dueDay: number;
}

/**
 * The month whose bill a purchase falls in, named after the month the bill is due.
 * A purchase made on the closing day already goes to the next bill.
 */
export function billMonth(purchaseDate: string, { closingDay, dueDay }: CardCycle): Month {
  const purchaseMonth = monthOf(purchaseDate);
  const closesIn =
    purchaseDate < dateIn(purchaseMonth, closingDay) ? purchaseMonth : addMonths(purchaseMonth, 1);
  return dueDay > closingDay ? closesIn : addMonths(closesIn, 1);
}
