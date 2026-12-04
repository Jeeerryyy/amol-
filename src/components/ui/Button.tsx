import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx } from '../../lib/hooks';

export type ButtonVariant = 'primary' | 'dark' | 'cream' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-orange text-roast border-2 border-roast shadow-[var(--shadow-hard)] hov:bg-cream hov:-translate-y-0.5 active:translate-y-0',
  dark:
    'on-ink bg-roast text-cream border-2 border-roast shadow-[var(--shadow-hard-sm)] hov:bg-espresso hov:-translate-y-0.5 active:translate-y-0',
  cream:
    'bg-cream text-roast border-2 border-roast shadow-[var(--shadow-hard)] hov:bg-sand hov:-translate-y-0.5 active:translate-y-0',
  outline:
    'bg-transparent text-roast border-2 border-roast hov:bg-roast hov:text-cream',
  ghost:
    'bg-transparent text-roast border-2 border-transparent hov:bg-sand',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 text-[15px]',
  md: 'h-12 px-6 text-[17px]',
  lg: 'h-14 px-8 text-[20px]',
};

const base =
  'condensed inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] select-none whitespace-nowrap transition-[transform,background-color,color,border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-out)] prs:scale-[0.97] disabled:pointer-events-none disabled:opacity-45';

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
          className="round size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      ) : (
        icon && <span className="inline-flex shrink-0 [&>svg]:size-4">{icon}</span>
      )}
      <span>{children}</span>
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
  roast: 'on-ink bg-roast text-cream hov:bg-espresso',
  orange: 'bg-orange text-roast border-2 border-roast hov:bg-cream',
  cream: 'bg-cream text-roast border-2 border-roast hov:bg-sand',
  sand: 'bg-sand text-roast border-2 border-roast hov:bg-latte',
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
        'round inline-flex items-center justify-center rounded-full select-none transition-[transform,background-color] duration-[var(--duration-fast)] prs:scale-95 disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-5',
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
