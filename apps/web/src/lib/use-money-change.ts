import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

/** After money changes, every month, the forecast and the repetitions may be different. */
export function useMoneyChange(): () => Promise<void> {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries({ queryKey: ['money'] }), [client]);
}
