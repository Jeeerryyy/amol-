import { CircleCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx, useFocusTrap, useReducedMotion } from '../../lib/hooks';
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

  const reduced = useReducedMotion();

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-scrim/55 backdrop-blur-[4px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0.01 : 0.14, ease: [0.22, 1, 0.36, 1] } }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: reduced ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] },
            }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.01 } }
                : { opacity: 0, y: 8, scale: 0.99, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }
            }
            className={cx(
              'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[var(--radius-lg)] border border-latte bg-cream shadow-[var(--shadow-float)] outline-none sm:rounded-[var(--radius-lg)]',
              size === 'md' ? 'sm:max-w-[520px]' : 'sm:max-w-[780px]'
            )}
          >
            <div className="flex items-center justify-between gap-4 border-b border-latte bg-white/70 px-6 pt-5 pb-3.5">
              <h2 className="display text-[28px] text-roast sm:text-[32px]">{title}</h2>
              <IconButton tone="cream" size="sm" aria-label="Close" onClick={onClose}>
                <X aria-hidden />
              </IconButton>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="border-t border-latte bg-white/70 px-6 py-4">{footer}</div>}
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
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } }}
              exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }}
              className="on-ink round pointer-events-auto flex min-h-11 items-center gap-3 rounded-full border border-brand-orange/40 bg-maroon py-2 pr-4 pl-4 text-[14px] font-medium text-on-ink shadow-[var(--shadow-float)]"
            >
              <CircleCheck className="size-4 shrink-0 text-brand-orange" aria-hidden />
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
