/** The names of the queues, shared by who sends the jobs and who runs them. */
export const EMAIL_QUEUE = 'send-email';
export const EXTEND_SERIES_QUEUE = 'extend-series';
export const CLEAN_UP_QUEUE = 'clean-up';

export const QUEUES = [
  { name: EMAIL_QUEUE, retryLimit: 5, retryDelay: 10, retryBackoff: true, deleteAfterSeconds: 60 },
  { name: EXTEND_SERIES_QUEUE, retryLimit: 5, retryDelay: 60, retryBackoff: true },
  { name: CLEAN_UP_QUEUE, retryLimit: 2 },
];
