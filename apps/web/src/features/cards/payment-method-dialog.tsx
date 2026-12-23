'use client';

import { faTrash } from '@fortawesome/free-solid-svg-icons';
import {
  type Color,
  PAYMENT_KINDS,
  type PaymentKind,
  type PaymentMethod,
  paymentMethodInputSchema,
} from '@hestia/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { ColorChoice } from '@/design/color-choice';
import { Dialog } from '@/design/dialog';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { Select } from '@/design/select';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { CreditCard } from './credit-card';

interface PaymentMethodDialogProps {
  isOpen: boolean;
  /** The one being changed, or null for a new one. */
  method: PaymentMethod | null;
  onClose: () => void;
  onSaved?: (id: string) => void;
}

export function PaymentMethodDialog({ isOpen, onClose, ...props }: PaymentMethodDialogProps) {
  const t = useTranslations('cards');
  return (
    <Dialog
      isForm
      title={t(props.method ? 'editTitle' : 'newTitle')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <PaymentMethodForm {...props} onClose={onClose} />
    </Dialog>
  );
}

function PaymentMethodForm({ method, onClose, onSaved }: Omit<PaymentMethodDialogProps, 'isOpen'>) {
  const t = useTranslations();
  const days = Array.from({ length: 31 }, (_, index) => ({
    value: String(index + 1),
    label: t('cards.day', { day: index + 1 }),
  }));
  const client = useQueryClient();
  const [draft, setDraft] = useState({
    kind: method?.kind ?? ('credit_card' as PaymentKind),
    name: method?.name ?? '',
    color: method?.color ?? ('grape' as Color),
    closingDay: method?.closingDay ?? 1,
    dueDay: method?.dueDay ?? 10,
  });
  const change = (changes: Partial<typeof draft>) => setDraft({ ...draft, ...changes });
  const isCard = draft.kind === 'credit_card';
  const save = useAction(async () => {
    const input = validate(paymentMethodInputSchema, draft);
    const { id } = method
      ? await api.put<{ id: string }>(`/setup/payment-methods/${method.id}`, input)
      : await api.post<{ id: string }>('/setup/payment-methods', input);
    await client.invalidateQueries({ queryKey: queries.setup().queryKey });
    onSaved?.(id);
    onClose();
  });
  const remove = useAction(async () => {
    await api.delete(`/setup/payment-methods/${method?.id}`);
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
      {isCard && (
        <CreditCard
          name={draft.name || t('cards.yourCard')}
          color={draft.color}
          dueDay={draft.dueDay}
          className="mx-auto w-full max-w-72"
        />
      )}
      <Select
        label={t('cards.kind')}
        name="kind"
        options={PAYMENT_KINDS.map((kind) => ({ value: kind, label: t(`paymentKinds.${kind}`) }))}
        value={draft.kind}
        onChange={(kind) => change({ kind: kind as PaymentKind })}
      />
      <Field
        autoFocus
        label={t('common.name')}
        name="name"
        value={draft.name}
        onChange={(name) => change({ name })}
        placeholder={isCard ? t('cards.example') : t(`paymentKinds.${draft.kind}`)}
        autoComplete="off"
      />
      {isCard && (
        <div className="grid grid-cols-2 gap-4">
          <Select
            label={t('cards.closingDay')}
            name="closingDay"
            options={days}
            value={String(draft.closingDay)}
            onChange={(day) => change({ closingDay: Number(day) })}
          />
          <Select
            label={t('cards.paymentDay')}
            name="dueDay"
            options={days}
            value={String(draft.dueDay)}
            onChange={(day) => change({ dueDay: Number(day) })}
          />
        </div>
      )}
      <ColorChoice value={draft.color} onChange={(color) => change({ color })} />
      {problem && <Notice tone="problem">{problem.message}</Notice>}
      <div className="flex gap-3">
        {method && (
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
