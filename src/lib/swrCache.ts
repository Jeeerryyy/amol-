const memoryStore = new Map<string, { data: unknown; savedAt: number }>();

const DEFAULT_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours offline-friendly SWR retention

export function readPublicCache<T>(key: string, maxAgeMs = DEFAULT_MAX_AGE_MS): T | null {
  const mem = memoryStore.get(key);
  if (mem && Date.now() - mem.savedAt <= maxAgeMs) {
    return mem.data as T;
  }

  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`amol_swr_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: T; savedAt: number };
    if (!parsed || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > maxAgeMs) return null;
    memoryStore.set(key, { data: parsed.data, savedAt: parsed.savedAt });
    return parsed.data;
  } catch {
    return null;
  }
}

export function writePublicCache<T>(key: string, data: T): void {
  const entry = { data, savedAt: Date.now() };
  memoryStore.set(key, entry);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`amol_swr_${key}`, JSON.stringify(entry));
  } catch {
    // Ignore private browsing / quota errors
  }
}
