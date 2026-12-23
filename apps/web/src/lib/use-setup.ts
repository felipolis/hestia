import type { Category, PaymentMethod } from '@hestia/contracts';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queries } from './queries';

const NONE: never[] = [];

/** Categories and payment methods, in lists and by id. */
export function useSetup() {
  const { data } = useQuery(queries.setup());
  const categories: Category[] = data?.categories ?? NONE;
  const paymentMethods: PaymentMethod[] = data?.paymentMethods ?? NONE;
  return useMemo(
    () => ({
      currency: data?.currency ?? null,
      openingBalance: data?.openingBalance ?? 0,
      categories,
      paymentMethods,
      categoryById: new Map(categories.map((category) => [category.id, category])),
      methodById: new Map(paymentMethods.map((method) => [method.id, method])),
    }),
    [data, categories, paymentMethods],
  );
}
