import { useState } from 'react';
import { Problem, type ProblemCode } from './problem';
import { useFieldTexts, useProblemText } from './use-problem-text';

interface Action<Args extends unknown[]> {
  run: (...args: Args) => Promise<void>;
  pending: boolean;
  /** What went wrong, already in words. */
  error: { code: ProblemCode; message: string } | null;
  /** What is wrong with each field, by its name. */
  fields: Record<string, string>;
}

/** Runs something that may be refused, and keeps the refusal for the form to show. */
export function useAction<Args extends unknown[]>(
  action: (...args: Args) => Promise<void>,
): Action<Args> {
  const describe = useProblemText();
  const describeFields = useFieldTexts();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const run = async (...args: Args) => {
    if (pending) return;
    setPending(true);
    setProblem(null);
    try {
      await action(...args);
    } catch (reason) {
      if (!(reason instanceof Problem)) throw reason;
      setProblem(reason);
    } finally {
      setPending(false);
    }
  };
  return {
    run,
    pending,
    error: problem && { code: problem.code, message: describe(problem) },
    fields: describeFields(problem?.fields ?? {}),
  };
}
