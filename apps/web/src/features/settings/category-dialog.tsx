'use client';

import { faTrash } from '@fortawesome/free-solid-svg-icons';
import {
  CATEGORY_ICONS,
  type Category,
  type CategoryIcon,
  type CategoryInput,
  categoryInputSchema,
  type Direction,
} from '@hestia/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form, Label, Radio, RadioGroup } from 'react-aria-components';
import { Button } from '@/design/button';
import { ColorChoice } from '@/design/color-choice';
import { Dialog } from '@/design/dialog';
import { Field, labelClass } from '@/design/field';
import { Notice } from '@/design/notice';
import { CategoryTile } from '@/design/swatches';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';

interface CategoryDialogProps {
  isOpen: boolean;
  /** The category being changed, or null for a new one. */
  category: Category | null;
  direction: Direction;
  onClose: () => void;
  onSaved?: (id: string) => void;
}

export function CategoryDialog({ isOpen, onClose, ...props }: CategoryDialogProps) {
  const t = useTranslations('settings');
  return (
    <Dialog
      isForm
      title={t(props.category ? 'editCategory' : 'newCategory')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <CategoryForm {...props} onClose={onClose} />
    </Dialog>
  );
}

function CategoryForm({
  category,
  direction,
  onClose,
  onSaved,
}: Omit<CategoryDialogProps, 'isOpen'>) {
  const t = useTranslations();
  const client = useQueryClient();
  const [draft, setDraft] = useState<CategoryInput>(
    category ?? { name: '', direction, icon: 'receipt', color: 'honey' },
  );
  const save = useAction(async () => {
    const input = validate(categoryInputSchema, draft);
    const { id } = category
      ? await api.put<{ id: string }>(`/setup/categories/${category.id}`, input)
      : await api.post<{ id: string }>('/setup/categories', input);
    await client.invalidateQueries({ queryKey: queries.setup().queryKey });
    onSaved?.(id);
    onClose();
  });
  const remove = useAction(async () => {
    await api.delete(`/setup/categories/${category?.id}`);
    await client.invalidateQueries({ queryKey: queries.setup().queryKey });
    onClose();
  });
  const problem = save.error ?? remove.error;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // This form may be inside another one on the page.
    event.stopPropagation();
    void save.run();
  };
  return (
    <Form
      onSubmit={submit}
      validationErrors={save.fields}
      validationBehavior="aria"
      className="flex flex-col gap-6"
    >
      <div className="flex items-end gap-4">
        <CategoryTile icon={draft.icon} color={draft.color} size="large" />
        <Field
          autoFocus
          label={t('common.name')}
          name="name"
          value={draft.name}
          onChange={(name) => setDraft({ ...draft, name })}
          autoComplete="off"
          className="flex-1"
        />
      </div>
      <ColorChoice value={draft.color} onChange={(color) => setDraft({ ...draft, color })} />
      <RadioGroup
        value={draft.icon}
        onChange={(icon) => setDraft({ ...draft, icon: icon as CategoryIcon })}
        orientation="horizontal"
        className="flex flex-col gap-2"
      >
        <Label className={labelClass}>{t('settings.picture')}</Label>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5">
          {CATEGORY_ICONS.map((icon) => (
            <Radio
              key={icon}
              value={icon}
              aria-label={t(`icons.${icon}`)}
              className="focus-ring grid place-items-center rounded-[1.1rem] border-2 border-transparent p-1 data-[selected]:border-ink"
            >
              <CategoryTile icon={icon} color={draft.color} />
            </Radio>
          ))}
        </div>
      </RadioGroup>
      {problem && <Notice tone="problem">{problem.message}</Notice>}
      <div className="flex gap-3">
        {category && (
          <Button
            look="danger"
            icon={faTrash}
            isPending={remove.pending}
            onPress={() => remove.run()}
          >
            {t('common.delete')}
          </Button>
        )}
        <Button type="submit" size="large" isPending={save.pending} className="flex-1">
          {t('common.save')}
        </Button>
      </div>
    </Form>
  );
}
