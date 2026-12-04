import type { ReactNode } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cx } from '../../lib/hooks';
import { CoffeeCupDoodle, DosaDoodle, FriesDoodle, HandiDoodle, VegBurgerDoodle } from './Doodles';

export function Logo({
  size = 'md',
  tone = 'light',
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark' | 'orange';
}) {
  const s =
    size === 'sm'
      ? 'text-[17px]'
      : size === 'lg'
        ? 'text-[clamp(26px,4vw,38px)]'
        : 'text-[20px]';
  const fill =
    tone === 'dark'
      ? 'text-roast'
      : tone === 'orange'
        ? 'text-orange'
        : 'text-cream';
  const badgeBorder =
    tone === 'dark' ? 'border-leaf bg-cream' : 'border-leaf bg-cream';

  return (
    <span className={cx('wordmark inline-flex items-center gap-2.5', s, fill)}>
      <span
        className={cx(
          'inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] border-2 shadow-[2px_2px_0_#2A1710]',
          badgeBorder
        )}
        title="100% Pure Vegetarian"
        aria-hidden="true"
      >
        <span className="round size-2.5 rounded-full bg-leaf" />
      </span>
      <span className="navbar-brand-text inline-flex flex-col leading-none">
        <span className="navbar-title tracking-[-0.045em]">AMOL VEG</span>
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
      ? 'text-orange'
      : on === 'orange'
        ? 'text-roast'
        : 'text-orange-text';
  return (
    <p className={cx('condensed text-[15px] tracking-[0.06em] uppercase', c, className)}>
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
    <div className={cx('flex max-w-[780px] flex-col gap-3', wrap)}>
      {kicker && <Kicker on={on}>{kicker}</Kicker>}
      <h2 className={cx('display text-[clamp(44px,6vw,78px)]', titleC)}>{title}</h2>
      {subtitle && (
        <p className={cx('max-w-[540px] text-[17px] leading-relaxed font-medium', subC)}>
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
  scallopTo = 'var(--color-cream)',
}: {
  title: string;
  body: string;
  action?: ReactNode;
  scallopTo?: string;
}) {
  return (
    <section
      className="scallop on-ink doodles-dark relative overflow-x-clip bg-roast pt-24 pb-18 text-cream sm:pt-28 sm:pb-22"
      style={{ '--scallop': scallopTo } as React.CSSProperties}
    >
      <div className="container-page relative z-10 flex flex-col items-center text-center">
        <h1 className="display hero-poster-on-dark max-w-[16ch] text-[clamp(52px,9vw,108px)]">
          {title}
        </h1>

        <p className="mt-5 max-w-[580px] text-[17px] leading-relaxed font-semibold text-on-ink-muted sm:text-[19px]">
          {body}
        </p>

        {action && <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div>}
      </div>

      <DosaDoodle className="pointer-events-none absolute top-28 left-[5%] hidden size-14 -rotate-12 text-cream/15 lg:block" />
      <VegBurgerDoodle className="pointer-events-none absolute right-[6%] bottom-16 hidden size-14 rotate-12 text-cream/15 lg:block" />
      <FriesDoodle className="pointer-events-none absolute bottom-14 left-[9%] hidden size-12 rotate-6 text-cream/12 xl:block" />
      <HandiDoodle className="pointer-events-none absolute top-32 right-[10%] hidden size-12 -rotate-6 text-cream/12 xl:block" />
      <CoffeeCupDoodle className="pointer-events-none absolute top-52 left-[14%] hidden size-10 rotate-12 text-cream/10 xl:block" />
    </section>
  );
}

export function PureVegBadge({ label = '100% Pure Veg' }: { label?: string }) {
  return (
    <span className="condensed inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border-2 border-roast bg-cream px-2.5 py-0.5 text-[12px] text-roast">
      <span
        className="inline-flex size-3.5 items-center justify-center rounded-[3px] border border-leaf"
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
    <span className="condensed inline-flex items-center whitespace-nowrap rounded-[var(--radius-xs)] border border-roast/20 bg-sand px-2.5 py-1 text-[11px] tracking-[0.02em] text-roast">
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
    info: 'border-roast bg-sand text-roast',
    error: 'border-[#B71C1C] bg-[#FDECEC] text-[#7F1D1D]',
    success: 'border-leaf bg-[#E8F5E9] text-[#1B5E20]',
  };
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'rounded-[var(--radius-sm)] border-2 px-4 py-3 text-[14px] font-semibold',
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
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border-2 border-roast bg-sand px-6 py-12 text-center shadow-[var(--shadow-hard)]">
      <div className="inline-flex size-14 items-center justify-center rounded-full border-2 border-roast bg-cream text-roast">
        {icon ?? <UtensilsCrossed className="size-6" aria-hidden />}
      </div>
      <h3 className="display text-[28px] text-roast">{title}</h3>
      <p className="max-w-[420px] text-[15px] text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
