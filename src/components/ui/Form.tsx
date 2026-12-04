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
  'w-full rounded-[var(--radius-sm)] border-2 border-roast/25 bg-white px-4 text-[16px] text-roast transition-[border-color,box-shadow] duration-[var(--duration-fast)] placeholder:text-muted/75 hov:border-roast/50 focus:border-roast focus:shadow-[var(--shadow-hard-sm)] focus:outline-none disabled:cursor-not-allowed disabled:bg-sand disabled:text-muted aria-invalid:border-orange-text';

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
      <label htmlFor={id} className="text-[14px] font-bold text-roast">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({ id, describedBy, invalid: !!error })}
      {hint && !error && (
        <p id={hintId} className="text-[13px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-[13px] font-semibold text-orange-text">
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
        'inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] border-2 px-4 text-[14px] font-bold transition-[background-color,color,border-color,transform] duration-[var(--duration-fast)] prs:scale-95 disabled:cursor-not-allowed disabled:opacity-40',
        selected
          ? 'on-ink border-roast bg-roast text-cream shadow-[var(--shadow-hard-sm)]'
          : 'border-roast/25 bg-cream text-roast hov:border-roast',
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
