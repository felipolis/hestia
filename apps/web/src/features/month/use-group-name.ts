import { useTranslations } from 'next-intl';
import type { EntryGroup } from './groups';

/** What a group is called: the name the person gave, or one of ours in their language. */
export function useGroupName() {
  const t = useTranslations('groups');
  return ({ category, method, heading }: Pick<EntryGroup, 'category' | 'method' | 'heading'>) =>
    category?.name ?? method?.name ?? (heading ? t(heading) : '');
}
