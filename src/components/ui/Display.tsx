import type { ReactNode } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cx } from '../../lib/hooks';

export function Logo({
  size = 'md',
  tone = 'light',
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark' | 'orange';
}) {
  const s =
    size === 'sm'
      ? 'text-[19px]'
      : size === 'lg'
        ? 'text-[clamp(26px,3.6vw,36px)]'
        : 'text-[22px]';
  const fill =
    tone === 'dark'
      ? 'text-roast'
      : tone === 'orange'
        ? 'text-brand-orange-ink'
        : 'text-cream';

  return (
    <span className={cx('wordmark inline-flex items-center gap-2.5', s, fill)}>
      <span
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] border border-leaf bg-white"
        title="100% Pure Vegetarian"
        aria-hidden="true"
      >
        <span className="round size-2 rounded-full bg-leaf" />
      </span>
      <span className="navbar-brand-text inline-flex flex-col leading-none">
        <span className="navbar-title tracking-[-0.015em]">Amol Veg Resto</span>
      </span>
    </span>
  );
}

export function Kicker({
  children,
  on = 'cream',
  className,
}: {
  children: ReactNode;
  on?: 'cream' | 'orange' | 'dark';
  className?: string;
}) {
  const c =
    on === 'dark'
      ? 'text-brand-orange-on-dark'
      : on === 'orange'
        ? 'text-roast'
        : 'text-brand-orange-ink';
  return (
    <p className={cx('eyebrow', c, className)}>
      {children}
    </p>
  );
}

export function SectionHeading({
  kicker,
  title,
  subtitle,
  align = 'center',
  on = 'cream',
}: {
  kicker?: string;
  title: ReactNode;
  subtitle?: string;
  align?: 'center' | 'left';
  on?: 'cream' | 'orange' | 'dark';
}) {
  const wrap =
    align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start';
  const subC =
    on === 'dark'
      ? 'text-on-ink-muted'
      : on === 'orange'
        ? 'text-roast/90'
        : 'text-muted';
  const titleC = on === 'dark' ? 'text-cream' : 'text-roast';

  return (
    <div className={cx('flex max-w-[740px] flex-col gap-3', wrap)}>
      {kicker && <Kicker on={on}>{kicker}</Kicker>}
      <h2 className={cx('display text-[clamp(34px,4.6vw,54px)]', titleC)}>{title}</h2>
      {subtitle && (
        <p className={cx('max-w-[540px] text-[16px] leading-relaxed font-normal', subC)}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function PageHero({
  title,
  body,
  action,
  eyebrow = 'Amol Veg Resto · Since 1990',
  scallopTo = 'var(--ds-bg-canvas)',
}: {
  title: string;
  body: string;
  action?: ReactNode;
  eyebrow?: string;
  scallopTo?: string;
}) {
  return (
    <section
      className="on-ink scallop pattern-food-dark relative overflow-x-clip bg-maroon pt-24 pb-20 text-on-ink sm:pt-30 sm:pb-24"
      style={{ ['--scallop' as string]: scallopTo }}
    >
      <div className="container-page relative z-10 flex flex-col items-center text-center">
        {eyebrow && (
          <p className="eyebrow mb-3 text-brand-orange-on-dark">
            {eyebrow}
          </p>
        )}
        <h1 className="display max-w-[16ch] text-[clamp(40px,6vw,68px)] text-cream">
          {title}
        </h1>

        <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed font-normal text-on-ink-muted sm:text-[17.5px]">
          {body}
        </p>

        {action && <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div>}
      </div>
    </section>
  );
}

export function PureVegBadge({ label = '100% Pure Veg' }: { label?: string }) {
  return (
    <span className="round inline-flex items-center gap-1.5 rounded-full border border-latte bg-white/95 px-3 py-1 text-[11px] font-medium tracking-[0.03em] text-roast shadow-[var(--shadow-xs)]">
      <span
        className="inline-flex size-3 shrink-0 items-center justify-center rounded-[2.5px] border border-leaf"
        aria-hidden
      >
        <span className="round size-1.5 rounded-full bg-leaf" />
      </span>
      {label}
    </span>
  );
}

export function TagBadge({ tag }: { tag: string }) {
  return (
    <span className="round inline-flex items-center whitespace-nowrap rounded-full border border-latte bg-sand px-3 py-1 text-[11px] font-medium tracking-[0.02em] text-roast">
      {tag}
    </span>
  );
}

export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'error' | 'success';
  children: ReactNode;
}) {
  const map = {
    info: 'border-latte bg-sand text-roast',
    error: 'border-[#D99B9B] bg-[#FDF2F2] text-[#7F1D1D]',
    success: 'border-[#A7D3B4] bg-[#EBF4EE] text-[#1B5E20]',
  };
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'rounded-[var(--radius-sm)] border px-4 py-3 text-[14px] font-medium',
        map[tone]
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-latte bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
      <div className="inline-flex size-12 items-center justify-center rounded-full border border-latte bg-cream text-maroon">
        {icon ?? <UtensilsCrossed className="size-5" aria-hidden />}
      </div>
      <h3 className="display text-[26px] text-roast">{title}</h3>
      <p className="max-w-[420px] text-[15px] text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
