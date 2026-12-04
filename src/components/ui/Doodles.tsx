import { cx } from '../../lib/hooks';

export function DosaDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cx('size-12', className)} aria-hidden>
      <path
        d="M8 44 L22 18 L54 40 Q32 50 8 44Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M16 41 Q30 33 44 37" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="48" cy="48" r="6" stroke="currentColor" strokeWidth="2.8" />
    </svg>
  );
}

export function VegBurgerDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cx('size-12', className)} aria-hidden>
      <path
        d="M12 28c0-11 9-18 20-18s20 7 20 18H12z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M9 35h46" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path
        d="M12 42c6 4 13 2 20 2s14 2 20-2v5c0 4-4 7-9 7H21c-5 0-9-3-9-7v-5z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FriesDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cx('size-12', className)} aria-hidden>
      <path
        d="M16 26l4 28h24l4-28H16z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M21 26V12h5v14M30 26V9h5v17M39 26V14h5v12"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HandiDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cx('size-12', className)} aria-hidden>
      <path d="M18 24h28l4 10c0 11-7 18-18 18s-18-7-18-18l4-10z" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M14 24h36" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M26 14c2-3 4-3 4-6M36 14c2-3 4-3 4-6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function CoffeeCupDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cx('size-12', className)} aria-hidden>
      <path d="M16 24h28v16c0 8-6 14-14 14s-14-6-14-14V24z" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M44 28h4a5 5 0 0 1 0 10h-4" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M12 56h36" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function Cloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 76" fill="none" className={className} aria-hidden>
      <path
        d="M32 66h116c15 0 24-9 24-21 0-11-8-19-19-20-3-12-14-20-27-20-8 0-15 3-20 8-5-7-13-11-22-11-16 0-28 11-30 26-14 2-24 10-24 22 0 10 9 16 22 16z"
        fill="#FFF8F0"
        stroke="#2A1710"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WavyRibbon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 520"
      fill="none"
      preserveAspectRatio="none"
      className={className}
      aria-hidden
    >
      <path
        d="M-60 400 C 120 400, 140 160, 290 160 C 440 160, 440 360, 590 360 C 740 360, 740 130, 890 130 C 1040 130, 1040 350, 1190 350 C 1340 350, 1340 210, 1500 210"
        stroke="#F5B31B"
        strokeWidth="92"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GroundLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 18"
      fill="none"
      preserveAspectRatio="none"
      className={cx('text-roast', className)}
      aria-hidden
    >
      <path
        d="M4 11 Q 300 4 600 10 T 1196 9"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
