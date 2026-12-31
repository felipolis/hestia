'use client';

import { faXmark } from '@fortawesome/free-solid-svg-icons';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button, IconButton } from './button';
import type { ButtonLook } from './button-class';
import { Notice } from './notice';

/** Comes up from the bottom on a phone, stands in the middle on a larger screen. */
export function Dialog({
  title,
  isOpen,
  onClose,
  wide,
  isForm,
  children,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  wide?: boolean;
  /** A stray touch outside must not throw away what was being filled in. */
  isForm?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('common');
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable={!isForm}
      className="fixed inset-0 z-50 flex h-(--visual-viewport-height) items-end justify-center bg-coal/60 data-[entering]:animate-fade sm:items-center sm:p-6"
    >
      <Modal
        className={clsx(
          'flex max-h-[94%] w-full flex-col overflow-hidden rounded-t-[2rem] bg-paper shadow-float data-[entering]:animate-rise sm:max-h-full sm:rounded-[2rem]',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <AriaDialog className="flex min-h-0 flex-col outline-none">
          <header className="flex items-center justify-between gap-4 pt-5 pr-4 pb-3 pl-6">
            <Heading slot="title" className="font-semibold font-display text-2xl">
              {title}
            </Heading>
            <IconButton icon={faXmark} label={t('close')} onPress={onClose} />
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pt-1 pb-(--dialog-end) [--dialog-end:max(1.5rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}

/** Asks before something that cannot be taken back. */
export function Confirmation({
  title,
  isOpen,
  onClose,
  children,
  error,
  actions,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  error?: string;
  actions: { label: string; look?: ButtonLook; pending?: boolean; onPress: () => void }[];
}) {
  const t = useTranslations('common');
  return (
    <Dialog title={title} isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="text-soft">{children}</div>
        {error && <Notice tone="problem">{error}</Notice>}
        <div className="flex flex-col gap-2.5">
          {actions.map(({ label, look = 'danger', pending, onPress }) => (
            <Button key={label} look={look} isPending={pending} onPress={onPress}>
              {label}
            </Button>
          ))}
          <Button look="quiet" onPress={onClose}>
            {t('cancel')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
