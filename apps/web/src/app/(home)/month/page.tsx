import { monthOf, today } from '@hestia/money';
import { redirect } from 'next/navigation';

export default function CurrentMonthPage() {
  redirect(`/month/${monthOf(today())}`);
}
