export interface CacheStrategy {
  name: string;
  shouldCache(request: Request): boolean;
  getCacheKey(request: Request): string;
  getCacheName(): string;
  getTTL(): number;
  shouldRefresh(cachedAt: number): boolean;
}

export class LRUCacheStrategy implements CacheStrategy {
  public name = "lru";
  private maxSize: number;
  private accessOrder: Map<string, number>;
  private cacheName: string;
  private ttl: number;

  constructor(cacheName: string = "lru-cache", maxSize: number = 100, ttl: number = 3600000) {
    this.maxSize = maxSize;
    this.accessOrder = new Map();
    this.cacheName = cacheName;
    this.ttl = ttl;
  }

  public shouldCache(request: Request): boolean {
    const url = new URL(request.url);
    const extensions = [".jpg", ".jpeg", ".png", ".webp", ".mp4", ".css", ".js"];
    return extensions.some(ext => url.pathname.endsWith(ext));
  }

  public getCacheKey(request: Request): string {
    return request.url;
  }

  public getCacheName(): string {
    return this.cacheName;
  }

  public getTTL(): number {
    return this.ttl;
  }

  public shouldRefresh(cachedAt: number): boolean {
    return Date.now() - cachedAt > this.ttl;
  }

  public recordAccess(key: string): void {
    const timestamp = Date.now();
    this.accessOrder.delete(key);
    this.accessOrder.set(key, timestamp);
    
    if (this.accessOrder.size > this.maxSize) {
      const oldestKey = this.accessOrder.keys().next().value;
      this.accessOrder.delete(oldestKey);
      this.evictFromCache(oldestKey);
    }
  }

  private async evictFromCache(key: string): Promise<void> {
    const cache = await caches.open(this.cacheName);
    await cache.delete(key);
  }
}

export class TTLBasedStrategy implements CacheStrategy {
  public name = "ttl";
  private ttl: number;
  private cacheName: string;

  constructor(cacheName: string = "ttl-cache", ttl: number = 86400000) {
    this.ttl = ttl;
    this.cacheName = cacheName;
  }

  public shouldCache(request: Request): boolean {
    const url = new URL(request.url);
    return url.pathname.match(/\.(jpg|jpeg|png|webp|mp4)$/) !== null;
  }

  public getCacheKey(request: Request): string {
    return `${request.url}#${Date.now()}`;
  }

  public getCacheName(): string {
    return this.cacheName;
  }

  public getTTL(): number {
    return this.ttl;
  }

  public shouldRefresh(cachedAt: number): boolean {
    return Date.now() - cachedAt > this.ttl;
  }
}

export class StaleWhileRevalidateStrategy implements CacheStrategy {
  public name = "stale-while-revalidate";
  private cacheName: string;
  private ttl: number;

  constructor(cacheName: string = "swr-cache", ttl: number = 86400000) {
    this.cacheName = cacheName;
    this.ttl = ttl;
  }

  public shouldCache(request: Request): boolean {
    const url = new URL(request.url);
    return url.pathname.match(/\.(jpg|jpeg|png|webp|mp4|css|js)$/) !== null;
  }

  public getCacheKey(request: Request): string {
    return request.url;
  }

  public getCacheName(): string {
    return this.cacheName;
  }

  public getTTL(): number {
    return this.ttl;
  }

  public shouldRefresh(cachedAt: number): boolean {
    return Date.now() - cachedAt > this.ttl;
  }
}

export class CacheStrategyManager {
  private strategies: Map<string, CacheStrategy>;

  constructor() {
    this.strategies = new Map();
  }

  public registerStrategy(strategy: CacheStrategy): void {
    this.strategies.set(strategy.name, strategy);
  }

  public getStrategy(name: string): CacheStrategy | undefined {
    return this.strategies.get(name);
  }

  public getBestStrategy(request: Request): CacheStrategy | undefined {
    const url = request.url;
    
    if (url.match(/\.(mp4)$/)) {
      return this.strategies.get("stale-while-revalidate");
    }
    
    if (url.match(/\.(jpg|jpeg|png|webp)$/)) {
      return this.strategies.get("lru");
    }
    
    return this.strategies.get("ttl");
  }

  public async applyStrategy(request: Request, strategy: CacheStrategy): Promise<Response> {
    const cache = await caches.open(strategy.getCacheName());
    const cacheKey = strategy.getCacheKey(request);
    const cached = await cache.match(cacheKey);
    
    if (cached) {
      const cachedAt = parseInt(cached.headers.get("x-cached-at") || "0", 10);
      
      if (!strategy.shouldRefresh(cachedAt)) {
        if (strategy.name === "lru") {
          (strategy as LRUCacheStrategy).recordAccess(cacheKey);
        }
        return cached;
      }
      
      if (strategy.name === "stale-while-revalidate") {
        this.revalidateInBackground(request, cache, cacheKey);
        return cached;
      }
    }
    
    const response = await fetch(request);
    
    if (response.ok && strategy.shouldCache(request)) {
      const responseToCache = response.clone();
      const headers = new Headers(responseToCache.headers);
      headers.set("x-cached-at", Date.now().toString());
      
      const cachedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers
      });
      
      await cache.put(cacheKey, cachedResponse);
      
      if (strategy.name === "lru") {
        (strategy as LRUCacheStrategy).recordAccess(cacheKey);
      }
    }
    
    return response;
  }

  private async revalidateInBackground(request: Request, cache: Cache, cacheKey: string): Promise<void> {
    try {
      const response = await fetch(request);
      
      if (response.ok) {
        await cache.put(cacheKey, response);
      }
    } catch (error) {
      console.error("Background revalidation failed:", error);
    }
  }
}