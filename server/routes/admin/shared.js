export const SEO_PAGE_NAMES = {
  home: 'Homepage',
  about: 'About Us',
  gallery: 'Photo Gallery',
  contact: 'Contact & Location',
  menu: 'Digital Menu',
  'special-menu': 'Special Menu',
  review: 'Review Portal',
  'privacy-policy': 'Privacy Policy',
  'terms-and-conditions': 'Terms & Conditions',
};

export function isSafeRedirectDestination(raw) {
  if (raw === undefined || raw === null) return true;
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(trimmed);
}

export function isSafeActionUrl(raw) {
  if (!raw || typeof raw !== 'string') return true;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  return /^(https?:\/\/|tel:|mailto:|\/|#)/i.test(trimmed);
}

export function isSafeMediaUrl(raw) {
  if (raw === undefined || raw === null) return true;
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  return /^(https?:\/\/|\/)/i.test(trimmed);
}

export function isSafeHexColor(raw) {
  return typeof raw === 'string' && /^#[0-9a-f]{3,8}$/i.test(raw.trim());
}

/**
 * Compute start-of-day (00:00:00.000) in Asia/Kolkata (+05:30) as a UTC ISO timestamp,
 * independent of the host OS/Vercel runtime timezone.
 */
export function getIstMidnightIso(now = new Date()) {
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const istShifted = new Date(now.getTime() + IST_OFFSET_MS);
  const midnightIstAsUtc = Date.UTC(
    istShifted.getUTCFullYear(),
    istShifted.getUTCMonth(),
    istShifted.getUTCDate(),
    0,
    0,
    0,
    0
  );
  return new Date(midnightIstAsUtc - IST_OFFSET_MS).toISOString();
}

export function parseSchemaBody(schema, body) {
  const result = schema.safeParse(body || {});
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const pathPrefix = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
    return {
      ok: false,
      error: `${pathPrefix}${firstIssue?.message || 'Invalid request payload.'}`,
    };
  }
  return { ok: true, data: result.data };
}
