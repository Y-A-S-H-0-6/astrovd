/**
 * AstroVD High-Performance Client-Side In-Memory Cache
 *
 * Implements:
 * 1. Instant 0ms page navigation by reusing fresh data.
 * 2. Inflight request deduplication (prevents redundant parallel fetches).
 * 3. Granular cache keys including pagination, search, category, and sorting.
 * 4. Stale-While-Revalidate pattern (renders cached data instantly, background refreshes if expired).
 * 5. Real-time WebSocket invalidation when admin creates, edits, publishes, or deletes content.
 */

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class PublicMemoryCache {
  private cache = new Map<string, CacheEntry<any>>();
  private inflight = new Map<string, Promise<any>>();
  private defaultTTL = 5 * 60 * 1000; // 5 minutes default freshness

  /**
   * Return cached data if present and within TTL.
   */
  get<T>(key: string, ttlMs: number = this.defaultTTL): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > ttlMs) {
      return null;
    }
    return entry.data as T;
  }

  /**
   * Return cached data even if expired (for Stale-While-Revalidate UI display).
   */
  getStale<T>(key: string, ttlMs: number = this.defaultTTL): { data: T; isStale: boolean } | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    const isStale = Date.now() - entry.timestamp > ttlMs;
    return { data: entry.data as T, isStale };
  }

  /**
   * Set cache entry with current timestamp.
   */
  set<T>(key: string, data: T): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Deduplicate requests and fetch with cache support.
   */
  async fetchDeduplicated<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: { ttlMs?: number; forceRefresh?: boolean }
  ): Promise<{ data: T; fromCache: boolean }> {
    const ttl = options?.ttlMs ?? this.defaultTTL;

    if (!options?.forceRefresh) {
      const cached = this.get<T>(key, ttl);
      if (cached !== null) {
        return { data: cached, fromCache: true };
      }
    }

    // Reuse existing in-flight request if one is already pending
    const existing = this.inflight.get(key);
    if (existing) {
      const data = await existing;
      return { data, fromCache: false };
    }

    const promise = (async () => {
      try {
        const result = await fetcher();
        this.set(key, result);
        return result;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    const data = await promise;
    return { data, fromCache: false };
  }

  /**
   * Invalidate cache keys matching a prefix or domain.
   * e.g. invalidate('products') clears all products cache keys.
   */
  invalidate(prefix: string): void {
    const p = prefix.toLowerCase();
    for (const key of this.cache.keys()) {
      if (key.toLowerCase().startsWith(p) || key.toLowerCase().includes(`:${p}:`) || key.toLowerCase().includes(`${p}_`)) {
        this.cache.delete(key);
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('astro:cache_invalidated', { detail: { prefix } }));
    }
  }

  /**
   * Clear all cache entries.
   */
  clear(): void {
    this.cache.clear();
    this.inflight.clear();
  }
}

export const publicCache = new PublicMemoryCache();

// Helpers to construct unique, isolated cache keys
export const cacheKeys = {
  products: (params: { page: number; limit: number; category?: string; search?: string; sort?: string; lang?: string }) => {
    const c = (params.category || 'all').toLowerCase().trim();
    const q = (params.search || '').toLowerCase().trim();
    const s = (params.sort || 'popular').toLowerCase().trim();
    const l = (params.lang || 'en').toLowerCase().trim();
    return `products:p=${params.page}:l=${params.limit}:c=${c}:q=${q}:s=${s}:lang=${l}`;
  },
  services: (params: { page?: number; limit?: number; category?: string; search?: string; sort?: string }) => {
    const p = params.page ?? 1;
    const l = params.limit ?? 9;
    const c = (params.category || 'all').toLowerCase().trim();
    const q = (params.search || '').toLowerCase().trim();
    const s = (params.sort || 'featured').toLowerCase().trim();
    return `services:p=${p}:l=${l}:c=${c}:q=${q}:s=${s}`;
  },
  servicesCarousel: () => 'services:carousel',
  gallery: (params: { page?: number; limit?: number; category?: string; context?: 'preview' | 'page' }) => {
    const ctx = params.context || (params.limit === 12 ? 'preview' : 'page');
    const p = params.page ?? 1;
    const l = params.limit ?? (ctx === 'preview' ? 12 : 9);
    const c = (params.category || 'all').toLowerCase().trim();
    return `gallery:${ctx}:p=${p}:l=${l}:c=${c}`;
  },
  galleryAccumulated: (category = 'all') => {
    const c = (category || 'all').toLowerCase().trim();
    return `gallery:accumulated:c=${c}`;
  },
  blogs: (params: { page?: number; limit?: number; category?: string; search?: string }) => {
    const p = params.page ?? 1;
    const l = params.limit ?? 6;
    const c = (params.category || 'all').toLowerCase().trim();
    const q = (params.search || '').toLowerCase().trim();
    return `blogs:p=${p}:l=${l}:c=${c}:q=${q}`;
  },
};

