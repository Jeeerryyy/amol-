import { Check, ChevronDown } from 'lucide-react';
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from '../../lib/hooks';

const control =
  'w-full rounded-[var(--radius-sm)] border border-latte bg-white px-4 text-[15px] text-roast transition-[border-color,box-shadow] duration-[var(--duration-fast)] placeholder:text-muted/70 hov:border-stone focus:border-maroon focus:shadow-[var(--focus-ring)] focus:outline-none disabled:cursor-not-allowed disabled:bg-sand disabled:text-muted aria-invalid:border-[#9B2C2C]';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

export function Field({ label, error, hint, optional, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[13.5px] font-medium text-roast">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({ id, describedBy, invalid: !!error })}
      {hint && !error && (
        <p id={hintId} className="text-[12.5px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-[12.5px] font-medium text-[#9B2C2C]">
          {error}
        </p>
      )}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  wrapClass?: string;
};

export function TextField({ label, error, hint, optional, wrapClass, className, ...rest }: InputProps) {
  return (
    <Field label={label} error={error} hint={hint} optional={optional} className={wrapClass}>
      {({ id, describedBy, invalid }) => (
        <input
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cx(control, 'h-12', className)}
          {...rest}
        />
      )}
    </Field>
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  wrapClass?: string;
};

export function SelectField({
  label,
  error,
  hint,
  optional,
  wrapClass,
  className,
  children,
  ...rest
}: SelectProps) {
  return (
    <Field label={label} error={error} hint={hint} optional={optional} className={wrapClass}>
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <select
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={cx(control, 'h-12 appearance-none pr-10', className)}
            {...rest}
          >
            {children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
        </div>
      )}
    </Field>
  );
}

type AreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  wrapClass?: string;
};

export function TextArea({ label, error, hint, optional, wrapClass, className, ...rest }: AreaProps) {
  return (
    <Field label={label} error={error} hint={hint} optional={optional} className={wrapClass}>
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cx(control, 'min-h-28 py-3', className)}
          {...rest}
        />
      )}
    </Field>
  );
}

export function Chip({
  selected,
  onClick,
  children,
  disabled,
  className,
  count,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'round inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[13.5px] font-medium transition-[transform,background-color,color,border-color,box-shadow] duration-[120ms] ease-[var(--ease-out)] prs:scale-[0.97] prs:duration-[80ms] disabled:cursor-not-allowed disabled:opacity-40',
        selected
          ? 'on-ink border-maroon bg-maroon text-on-ink shadow-[var(--shadow-card)]'
          : 'border-latte bg-white text-roast hov:border-stone hov:bg-sand',
        className
      )}
    >
      {selected && <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden />}
      <span>{children}</span>
      {count != null && (
        <span className={cx('text-[12px]', selected ? 'text-on-ink-muted' : 'text-muted')}>
          {count}
        </span>
      )}
    </button>
  );
}
