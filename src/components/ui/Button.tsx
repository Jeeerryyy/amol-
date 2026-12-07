import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '../../lib/hooks';

export type ButtonVariant = 'primary' | 'dark' | 'cream' | 'outline' | 'outline-light' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary:
    'on-ink bg-maroon text-on-ink border border-maroon shadow-[var(--shadow-card)] hov:bg-maroon-hover hov:border-maroon-hover hov:-translate-y-0.5 hov:shadow-[var(--shadow-hover)] active:translate-y-0',
  dark:
    'on-ink bg-roast text-cream border border-roast shadow-[var(--shadow-card)] hov:bg-espresso hov:-translate-y-0.5 hov:shadow-[var(--shadow-hover)] active:translate-y-0',
  cream:
    'bg-white text-roast border border-latte shadow-[var(--shadow-xs)] hov:bg-sand hov:border-stone hov:-translate-y-0.5 hov:shadow-[var(--shadow-card)] active:translate-y-0',
  outline:
    'bg-transparent text-roast border border-stone hov:bg-maroon hov:border-maroon hov:text-on-ink',
  'outline-light':
    'on-ink bg-transparent text-cream border border-cream/40 hov:bg-cream hov:border-cream hov:text-maroon',
  ghost:
    'bg-transparent text-roast border border-transparent hov:bg-sand',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 py-2 text-[13.5px] sm:px-5 sm:text-[14px]',
  md: 'min-h-11 px-5 py-2.5 text-[14.5px] sm:px-6 sm:text-[15px]',
  lg: 'min-h-12 px-6 py-3 text-[15px] sm:px-7 sm:text-[15.5px]',
};

const base =
  'round inline-flex max-w-full items-center justify-center gap-2 rounded-full font-medium tracking-[0.01em] text-center leading-tight select-none whitespace-normal sm:whitespace-nowrap transition-[transform,background-color,color,border-color,box-shadow] duration-[120ms] ease-[var(--ease-out)] prs:scale-[0.97] prs:duration-[80ms] disabled:pointer-events-none disabled:opacity-45';

function Content({
  children,
  icon,
  iconRight,
  loading,
}: {
  children: ReactNode;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
}) {
  return (
    <>
      {loading ? (
        <span
          className="round size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      ) : (
        icon && <span className="inline-flex shrink-0 [&>svg]:size-4">{icon}</span>
      )}
      <span className="min-w-0 break-words">{children}</span>
      {!loading && iconRight && <span className="inline-flex shrink-0 [&>svg]:size-4">{iconRight}</span>}
    </>
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', icon, iconRight, loading, disabled, className, children, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cx(base, variants[variant], sizes[size], className)}
      {...rest}
    >
      <Content icon={icon} iconRight={iconRight} loading={loading}>
        {children}
      </Content>
    </button>
  )
);
Button.displayName = 'Button';

export type ButtonLinkProps = LinkProps & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
};

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cx(base, variants[variant], sizes[size], className)} {...rest}>
      <Content icon={icon} iconRight={iconRight}>
        {children}
      </Content>
    </Link>
  );
}

export type ButtonAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
};

export function ButtonAnchor({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  className,
  children,
  ...rest
}: ButtonAnchorProps) {
  return (
    <a className={cx(base, variants[variant], sizes[size], className)} {...rest}>
      <Content icon={icon} iconRight={iconRight}>
        {children}
      </Content>
    </a>
  );
}

const iconTones = {
  roast: 'on-ink bg-maroon text-on-ink border border-maroon hov:bg-maroon-hover',
  orange: 'on-ink bg-brand-orange text-roast border border-brand-orange hov:bg-brand-orange-hover',
  cream: 'bg-white text-roast border border-latte shadow-[var(--shadow-xs)] hov:bg-sand',
  sand: 'bg-sand text-roast border border-latte hov:bg-latte',
  ghost: 'bg-transparent text-roast hov:bg-sand',
};

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  'aria-label': string;
  tone?: keyof typeof iconTones;
  size?: 'sm' | 'md';
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ tone = 'roast', size = 'md', className, children, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cx(
        'round inline-flex items-center justify-center rounded-full select-none transition-[transform,background-color,color,border-color] duration-[120ms] ease-[var(--ease-out)] prs:scale-[0.97] prs:duration-[80ms] disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-5',
        size === 'sm' ? 'size-10' : 'size-11',
        iconTones[tone],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  )
);
IconButton.displayName = 'IconButton';
