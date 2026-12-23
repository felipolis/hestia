'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { type ComponentProps, type ReactNode, useState } from 'react';
import { RouterProvider } from 'react-aria-components';
import { ToastProvider } from '@/design/toast';
import { createQueryClient } from '@/lib/query-client';

/** What the signed-in pages share: what was read from the API, and the toasts. */
export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [client] = useState(createQueryClient);
  type Navigate = ComponentProps<typeof RouterProvider>['navigate'];
  return (
    <RouterProvider navigate={router.push as Navigate}>
      <QueryClientProvider client={client}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </RouterProvider>
  );
}
