export interface CacheEntry<T> {
  data: T;
  savedAt: number;
}

export class ResourceCache {
  private readonly memory = new Map<string, CacheEntry<unknown>>();
  private readonly defaultMaxAgeMs: number;
  private readonly storagePrefix: string | null;

  constructor({
    defaultMaxAgeMs,
    storagePrefix = null,
  }: {
    defaultMaxAgeMs: number;
    storagePrefix?: string | null;
  }) {
    this.defaultMaxAgeMs = defaultMaxAgeMs;
    this.storagePrefix = storagePrefix;
  }

  read<T>(key: string, maxAgeMs = this.defaultMaxAgeMs): T | null {
    const hit = this.memory.get(key);
    if (hit) {
      if (Date.now() - hit.savedAt <= maxAgeMs) {
        return hit.data as T;
      }
      this.memory.delete(key);
    }

    if (!this.storagePrefix || typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(`${this.storagePrefix}${key}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (!parsed || typeof parsed.savedAt !== 'number') return null;
      if (Date.now() - parsed.savedAt > maxAgeMs) return null;
      this.memory.set(key, { data: parsed.data, savedAt: parsed.savedAt });
      return parsed.data;
    } catch {
      return null;
    }
  }

  write<T>(key: string, data: T): void {
    const entry: CacheEntry<T> = { data, savedAt: Date.now() };
    this.memory.set(key, entry);
    if (!this.storagePrefix || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`${this.storagePrefix}${key}`, JSON.stringify(entry));
    } catch {
      // Ignore private browsing or storage quota errors
    }
  }

  delete(key: string): void {
    this.memory.delete(key);
  }

  deleteByPrefix(prefix: string): void {
    for (const key of Array.from(this.memory.keys())) {
      if (key.startsWith(prefix)) {
        this.memory.delete(key);
      }
    }
  }

  clear(): void {
    this.memory.clear();
  }
}
