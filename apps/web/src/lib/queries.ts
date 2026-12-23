import type {
  HomeSetup,
  Me,
  MonthView,
  PasskeySummary,
  Series,
  SessionSummary,
} from '@hestia/contracts';
import type { Month, MonthBalance } from '@hestia/money';
import { queryOptions } from '@tanstack/react-query';
import { api } from './api';

type Read = <Answer>(path: string) => Promise<Answer>;

/** Everything read from the API. The server passes its own way of asking, to fill the first page. */
export const queries = {
  me: (read: Read = api.get) =>
    queryOptions({ queryKey: ['account'], queryFn: () => read<Me>('/account') }),
  passkeys: () =>
    queryOptions({
      queryKey: ['account', 'passkeys'],
      queryFn: () => api.get<PasskeySummary[]>('/account/passkeys'),
    }),
  sessions: () =>
    queryOptions({
      queryKey: ['account', 'sessions'],
      queryFn: () => api.get<SessionSummary[]>('/account/sessions'),
    }),
  setup: (read: Read = api.get) =>
    queryOptions({ queryKey: ['setup'], queryFn: () => read<HomeSetup>('/setup') }),
  month: (month: Month, read: Read = api.get) =>
    queryOptions({
      queryKey: ['money', 'month', month],
      queryFn: () => read<MonthView>(`/months/${month}`),
    }),
  forecast: (from: Month, to: Month, read: Read = api.get) =>
    queryOptions({
      queryKey: ['money', 'forecast', from, to],
      queryFn: () => read<MonthBalance[]>(`/forecast?from=${from}&to=${to}`),
    }),
  series: (read: Read = api.get) =>
    queryOptions({ queryKey: ['money', 'series'], queryFn: () => read<Series[]>('/series') }),
};
