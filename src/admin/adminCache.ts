import { ResourceCache } from '../lib/resourceCache';

const DEFAULT_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes fresh-feeling SWR window in memory

// Keep admin cache memory-only (no localStorage) to prevent persisting privileged responses on disk
const adminMemoryCache = new ResourceCache({
  defaultMaxAgeMs: DEFAULT_MAX_AGE_MS,
  storagePrefix: null,
});

export function normalizeAdminCacheKey(endpoint: string): string {
  if (endpoint.startsWith('/api/admin')) return endpoint;
  return endpoint.startsWith('/') ? `/api/admin${endpoint}` : `/api/admin/${endpoint}`;
}

export function readAdminCache<T>(endpoint: string, maxAgeMs = DEFAULT_MAX_AGE_MS): T | null {
  return adminMemoryCache.read<T>(normalizeAdminCacheKey(endpoint), maxAgeMs);
}

export function writeAdminCache<T>(endpoint: string, data: T): void {
  adminMemoryCache.write(normalizeAdminCacheKey(endpoint), data);
}

export function invalidateAdminCache(endpoints: string[]): void {
  for (const ep of endpoints) {
    adminMemoryCache.delete(normalizeAdminCacheKey(ep));
  }
}

export function invalidateAdminPrefix(prefix: string): void {
  adminMemoryCache.deleteByPrefix(normalizeAdminCacheKey(prefix));
}

export function invalidateAdminOnMutation(endpoint: string): void {
  const key = normalizeAdminCacheKey(endpoint);
  // Broad but clean domain invalidation so switching back shows fresh counts/state
  if (
    key.includes('/dishes') ||
    key.includes('/categories') ||
    key.includes('/menu') ||
    key.includes('/menu-tabs') ||
    key.includes('/settings')
  ) {
    invalidateAdminPrefix('/dishes');
    invalidateAdminPrefix('/categories');
    invalidateAdminPrefix('/dashboard');
    invalidateAdminPrefix('/menu');
    invalidateAdminPrefix('/menu-tabs');
    invalidateAdminPrefix('/settings');
    invalidateAdminPrefix('/popular-dishes');
    return;
  }
  if (key.includes('/qr-codes')) {
    invalidateAdminPrefix('/qr-codes');
    invalidateAdminPrefix('/dashboard');
    return;
  }
  if (key.includes('/gallery')) {
    invalidateAdminPrefix('/gallery');
    return;
  }
  if (key.includes('/reviews')) {
    invalidateAdminPrefix('/reviews');
    invalidateAdminPrefix('/dashboard');
    return;
  }
  if (key.includes('/inquiries')) {
    invalidateAdminPrefix('/inquiries');
    return;
  }
  if (
    key.includes('/popular-dishes') ||
    key.includes('/site-content') ||
    key.includes('/legal-pages') ||
    key.includes('/seo-pages')
  ) {
    invalidateAdminPrefix('/popular-dishes');
    invalidateAdminPrefix('/site-content');
    invalidateAdminPrefix('/legal-pages');
    invalidateAdminPrefix('/seo-pages');
    return;
  }
  if (key.includes('/auth')) {
    invalidateAdminPrefix('/auth');
  }
}

export function clearAdminCache(): void {
  adminMemoryCache.clear();
}
