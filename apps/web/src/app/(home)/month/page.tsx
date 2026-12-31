import { monthOf, today } from '@juno/money';
import { redirect } from 'next/navigation';

export default function CurrentMonthPage() {
  redirect(`/month/${monthOf(today())}`);
}
