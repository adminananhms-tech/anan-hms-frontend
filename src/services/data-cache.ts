/**
 * High-performance Stale-While-Revalidate (SWR) In-Memory & Session Cache
 * Keeps the website responsive with zero loading screens for cached views
 * while revalidating fresh data in the background.
 */

interface CacheEntry<T = unknown> {
  data: T;
  timestamp: number;
  ttl: number; // in milliseconds
}

class DataCacheManager {
  private memoryCache = new Map<string, CacheEntry>();
  private pendingRequests = new Map<string, Promise<unknown>>();
  private subscribers = new Map<string, Set<(data: unknown) => void>>();

  /**
   * Generates a stable cache key
   */
  public makeKey(endpoint: string, params?: Record<string, string>): string {
    if (!params || Object.keys(params).length === 0) {
      return endpoint.replace(/^\//, '');
    }
    const searchParams = new URLSearchParams(params);
    searchParams.sort();
    return `${endpoint.replace(/^\//, '')}?${searchParams.toString()}`;
  }

  /**
   * Reads from cache synchronously (memory first, then sessionStorage)
   */
  public get<T>(key: string): { data: T; isStale: boolean } | null {
    const entry = this.memoryCache.get(key) as CacheEntry<T> | undefined;
    const now = Date.now();

    if (entry) {
      const isStale = now - entry.timestamp > entry.ttl;
      return { data: entry.data, isStale };
    }

    // Check sessionStorage fallback for persistent fast warm-ups
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(`swr_cache_${key}`);
        if (raw) {
          const parsed = JSON.parse(raw) as CacheEntry<T>;
          // Populate memory cache
          this.memoryCache.set(key, parsed);
          const isStale = now - parsed.timestamp > parsed.ttl;
          return { data: parsed.data, isStale };
        }
      } catch {
        // Ignore storage errors
      }
    }

    return null;
  }

  /**
   * Writes data to cache and notifies any listening components
   */
  public set<T>(key: string, data: T, ttlMs = 180000): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttlMs,
    };

    this.memoryCache.set(key, entry);

    if (typeof window !== 'undefined') {
      try {
        // Save subset to session storage (skip excessively large payloads)
        sessionStorage.setItem(`swr_cache_${key}`, JSON.stringify(entry));
      } catch {
        // Storage limit exceeded, clean oldest items
        this.pruneStorage();
      }
    }

    // Notify subscribers
    const subs = this.subscribers.get(key);
    if (subs) {
      subs.forEach((cb) => {
        try {
          cb(data);
        } catch (e) {
          console.error('Cache subscriber notification error:', e);
        }
      });
    }
  }

  /**
   * Invalidate specific key or prefix pattern (e.g. after POST/PUT/DELETE mutations)
   */
  public invalidate(keyOrPrefix: string): void {
    const cleaned = keyOrPrefix.replace(/^\//, '');

    // Invalidate in memory
    this.memoryCache.forEach((_, key) => {
      if (key === cleaned || key.startsWith(`${cleaned}?`) || key.startsWith(cleaned)) {
        this.memoryCache.delete(key);
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(`swr_cache_${key}`);
        }
      }
    });
  }

  /**
   * Invalidate entire cache (e.g. on logout)
   */
  public clear(): void {
    this.memoryCache.clear();
    this.pendingRequests.clear();
    if (typeof window !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('swr_cache_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => sessionStorage.removeItem(k));
    }
  }

  /**
   * Deduplicate inflight network requests
   */
  public async dedupe<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key) as Promise<T>;
    }

    const promise = fetcher().finally(() => {
      this.pendingRequests.delete(key);
    });

    this.pendingRequests.set(key, promise);
    return promise;
  }

  /**
   * Subscribe to background updates for a cache key
   */
  public subscribe<T>(key: string, callback: (data: T) => void): () => void {
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }
    const subs = this.subscribers.get(key)!;
    subs.add(callback as (data: unknown) => void);

    return () => {
      subs.delete(callback as (data: unknown) => void);
      if (subs.size === 0) {
        this.subscribers.delete(key);
      }
    };
  }

  private pruneStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const keys: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('swr_cache_')) {
          keys.push(k);
        }
      }
      // Remove half of cache items to free up memory
      keys.slice(0, Math.ceil(keys.length / 2)).forEach((k) => sessionStorage.removeItem(k));
    } catch {
      // Ignore
    }
  }
}

export const dataCache = new DataCacheManager();
