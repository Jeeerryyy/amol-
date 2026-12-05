import { ResourceCache } from './resourceCache';

const DEFAULT_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours offline-friendly SWR retention
const publicCache = new ResourceCache({
  defaultMaxAgeMs: DEFAULT_MAX_AGE_MS,
  storagePrefix: 'amol_swr_',
});

export function readPublicCache<T>(key: string, maxAgeMs = DEFAULT_MAX_AGE_MS): T | null {
  return publicCache.read<T>(key, maxAgeMs);
}

export function writePublicCache<T>(key: string, data: T): void {
  publicCache.write(key, data);
}
