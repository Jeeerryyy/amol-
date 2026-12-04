import { CircleCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx, useFocusTrap } from '../../lib/hooks';
import { IconButton } from './Button';

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg';
}) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, open, onClose);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-scrim/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cx(
              'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[var(--radius-lg)] border-2 border-roast bg-cream shadow-[var(--shadow-float)] outline-none sm:rounded-[var(--radius-lg)]',
              size === 'md' ? 'sm:max-w-[520px]' : 'sm:max-w-[780px]'
            )}
          >
            <div className="flex items-center justify-between gap-4 border-b-2 border-latte px-6 pt-5 pb-3">
              <h2 className="display text-[28px] text-roast sm:text-[32px]">{title}</h2>
              <IconButton tone="sand" size="sm" aria-label="Close" onClick={onClose}>
                <X aria-hidden />
              </IconButton>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="border-t-2 border-latte bg-sand/60 px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

interface ToastItem {
  id: number;
  message: ReactNode;
  action?: ReactNode;
}

const ToastContext = createContext<(message: ReactNode, action?: ReactNode) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((message: ReactNode, action?: ReactNode) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-2), { id, message, action }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3600);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex flex-col items-center gap-2 px-4"
      >
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="on-ink pointer-events-auto flex min-h-12 items-center gap-3 rounded-[var(--radius-sm)] border-2 border-orange bg-roast py-2 pr-3 pl-4 text-[15px] font-semibold text-cream shadow-[var(--shadow-hard)]"
            >
              <CircleCheck className="size-4 shrink-0 text-orange" aria-hidden />
              <span>{t.message}</span>
              {t.action}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
