import type { FieldProblem } from '@hestia/contracts';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { Problem } from './problem';

/** Puts what went wrong in the person's language. */
export function useProblemText(): (error: unknown) => string {
  const t = useTranslations('problems');
  return useCallback(
    (error) => {
      const { code, values } = error instanceof Problem ? error : new Problem('UNEXPECTED');
      return code === 'FILE_TOO_FAR_AHEAD'
        ? t(code, { found: values.found ?? '', limit: values.limit ?? '' })
        : t(code);
    },
    [t],
  );
}

/** The same for each refused field of a form. */
export function useFieldTexts(): (fields: Record<string, FieldProblem>) => Record<string, string> {
  const t = useTranslations('fields');
  return (fields) =>
    Object.fromEntries(
      Object.entries(fields).map(([name, { code, limit = 0 }]) => [name, t(code, { limit })]),
    );
}
