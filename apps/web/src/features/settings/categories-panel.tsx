'use client';

import { faBoxArchive, faBoxOpen, faPlus } from '@fortawesome/free-solid-svg-icons';
import type { Category, Direction } from '@hestia/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, IconButton } from '@/design/button';
import { Segmented } from '@/design/choices';
import { CategoryTile } from '@/design/swatches';
import { useToast } from '@/design/toast';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useProblemText } from '@/lib/use-problem-text';
import { useSetup } from '@/lib/use-setup';
import { CategoryDialog } from './category-dialog';
import { Panel } from './panel';

const DIRECTIONS = [
  { value: 'expense', label: 'ofExpenses' },
  { value: 'income', label: 'ofIncome' },
] as const;

export function CategoriesPanel() {
  const t = useTranslations('settings');
  const common = useTranslations('common');
  const describe = useProblemText();
  const { categories } = useSetup();
  const client = useQueryClient();
  const toast = useToast();
  const [direction, setDirection] = useState<Direction>('expense');
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const { mutate: archive } = useMutation({
    mutationFn: ({ id, archived }: Category) =>
      api.patch(`/setup/categories/${id}`, { archived: !archived }),
    onError: (error) => toast(describe(error), true),
    onSuccess: (_, { archived }) => toast(common(archived ? 'backInUse' : 'archived')),
    onSettled: () => client.invalidateQueries({ queryKey: queries.setup().queryKey }),
  });
  const shown = categories
    .filter((category) => category.direction === direction)
    .sort((a, b) => Number(a.archived) - Number(b.archived));
  return (
    <Panel id="categories" title={t('categories')} description={t('categoriesText')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={t('categoryKind')}
          hideLabel
          options={DIRECTIONS.map(({ value, label }) => ({ value, label: t(label) }))}
          value={direction}
          onChange={setDirection}
        />
        <Button size="small" look="secondary" icon={faPlus} onPress={() => setEditing('new')}>
          {t('newCategory')}
        </Button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.map((category) => (
          <li
            key={category.id}
            className="relative flex items-center gap-3 rounded-[1.25rem] border-2 border-sunken p-2"
          >
            <AriaButton
              aria-label={common('edit', { name: category.name })}
              onPress={() => setEditing(category)}
              className="focus-ring absolute inset-0 rounded-[1.1rem]"
            />
            <span
              className={clsx(
                'flex min-w-0 flex-1 items-center gap-3',
                category.archived && 'opacity-60',
              )}
            >
              <CategoryTile icon={category.icon} color={category.color} />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {category.name}
                {category.archived && (
                  <span className="block text-soft text-xs">{common('archived')}</span>
                )}
              </span>
            </span>
            <IconButton
              icon={category.archived ? faBoxOpen : faBoxArchive}
              label={common(category.archived ? 'unarchive' : 'archive', { name: category.name })}
              onPress={() => archive(category)}
              className="relative z-10 text-soft data-[hovered]:bg-sunken data-[hovered]:text-ink"
            />
          </li>
        ))}
      </ul>
      <CategoryDialog
        isOpen={editing !== null}
        category={editing === 'new' ? null : editing}
        direction={direction}
        onClose={() => setEditing(null)}
      />
    </Panel>
  );
}
