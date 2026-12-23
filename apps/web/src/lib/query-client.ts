import { QueryClient } from '@tanstack/react-query';
import { Problem } from './problem';

const MAY_PASS = ['UNEXPECTED', 'OFFLINE'];

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // A refusal will not change by asking again; a failure on the way might.
        retry: (count, error) =>
          count < 2 && !(error instanceof Problem && !MAY_PASS.includes(error.code)),
      },
    },
  });
}
