export const SESSION_COOKIE_NAME = 'amol_admin_session';
export const SESSION_TTL_DAYS = 7;
export const SESSION_DEFAULT_TTL_DAYS = 1;
export const SESSION_REMEMBER_TTL_DAYS = 30;
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export const CLOUDINARY_ALLOWED_FOLDERS = [
  'amol-veg-resto/menu',
  'amol-veg-resto/categories',
  'amol-veg-resto/dishes',
  'amol-veg-resto/gallery',
  'amol-veg-resto/popular',
  'amol-veg-resto/seo',
  'amol-veg-resto/website',
  'restaurant/menu',
  'restaurant/dishes',
  'restaurant/gallery',
  'restaurant/popular',
  'restaurant/seo',
];

export const RATE_LIMITS = {
  LOGIN_MAX_ATTEMPTS: 5,
  LOGIN_LOCKOUT_MS: 15 * 60 * 1000,
  QR_SCANS_PER_MIN: 30, // Per-IP scan logging telemetry cap; redirects are never rate-limited
  REVIEW_EVENTS_PER_MIN: 30,
};

const SHARED_STYLE_FONT_MEDIA =
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' https: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';";

export const SECURITY_HEADERS = {
  CSP_PUBLIC: `default-src 'self'; script-src 'self' https://va.vercel-scripts.com; ${SHARED_STYLE_FONT_MEDIA} connect-src 'self' https:; frame-src 'self' https://www.google.com https://maps.google.com;`,
  CSP_ADMIN: `default-src 'self'; script-src 'self'; ${SHARED_STYLE_FONT_MEDIA} connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com https://generativelanguage.googleapis.com;`,
  CSP_MENU: `default-src 'self'; script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; ${SHARED_STYLE_FONT_MEDIA} connect-src 'self' https:; frame-src 'self';`,
  CSP_TRUSTED_TYPES_REPORT: "require-trusted-types-for 'script';",
};

