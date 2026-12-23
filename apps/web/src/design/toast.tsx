'use client';

import { faCheck, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from 'react';

interface Toast {
  id: number;
  message: string;
  isProblem: boolean;
}
const SHOWN_FOR = 4500;

const ToastContext = createContext<(message: string, isProblem?: boolean) => void>(() => {});

/** Says in passing that something was done, or that it was not. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const show = useCallback((message: string, isProblem = false) => {
    const id = nextId.current++;
    setToasts((shown) => [...shown.slice(-2), { id, message, isProblem }]);
    setTimeout(() => setToasts((shown) => shown.filter((toast) => toast.id !== id)), SHOWN_FOR);
  }, []);
  return (
    <ToastContext value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-60 flex flex-col items-center gap-2"
      >
        {toasts.map(({ id, message, isProblem }) => (
          <p
            key={id}
            className="flex animate-rise items-center gap-3 rounded-full bg-coal px-5 py-3 font-medium text-moonlight shadow-float"
          >
            <FontAwesomeIcon
              icon={isProblem ? faTriangleExclamation : faCheck}
              className={isProblem ? 'text-ember' : 'text-honey'}
            />
            {message}
          </p>
        ))}
      </div>
    </ToastContext>
  );
}
