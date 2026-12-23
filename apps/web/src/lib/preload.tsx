import 'server-only';
import { dehydrate, type FetchQueryOptions, HydrationBoundary } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createQueryClient } from './query-client';

/** Reads on the server what the page needs, so it opens already filled in. */
export async function Preload({
  queries,
  children,
}: {
  // Each query answers with a type of its own; here they only pass through.
  // biome-ignore lint/suspicious/noExplicitAny: a list of queries of different types
  queries: FetchQueryOptions<any, any, any, any>[];
  children: ReactNode;
}) {
  const client = createQueryClient();
  await Promise.all(queries.map((query) => client.prefetchQuery(query)));
  return <HydrationBoundary state={dehydrate(client)}>{children}</HydrationBoundary>;
}
