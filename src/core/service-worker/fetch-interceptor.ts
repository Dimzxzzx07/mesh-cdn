export class FetchInterceptor {
  private interceptors: Map<string, FetchInterceptorHandler>;
  private patterns: Map<RegExp, string>;
  private defaultHandler: FetchInterceptorHandler | null;

  constructor() {
    this.interceptors = new Map();
    this.patterns = new Map();
    this.defaultHandler = null;
  }

  public registerInterceptor(name: string, pattern: RegExp, handler: FetchInterceptorHandler): void {
    this.interceptors.set(name, handler);
    this.patterns.set(pattern, name);
  }

  public unregisterInterceptor(name: string): void {
    this.interceptors.delete(name);
    
    for (const [pattern, interceptorName] of this.patterns.entries()) {
      if (interceptorName === name) {
        this.patterns.delete(pattern);
      }
    }
  }

  public setDefaultHandler(handler: FetchInterceptorHandler): void {
    this.defaultHandler = handler;
  }

  public async intercept(request: Request): Promise<Response | null> {
    const url = request.url;
    
    for (const [pattern, interceptorName] of this.patterns.entries()) {
      if (pattern.test(url)) {
        const handler = this.interceptors.get(interceptorName);
        if (handler) {
          const response = await handler(request);
          if (response) {
            return response;
          }
        }
      }
    }

    if (this.defaultHandler) {
      return this.defaultHandler(request);
    }

    return null;
  }

  public createStreamInterceptor(): FetchInterceptorHandler {
    return async (request: Request) => {
      const response = await fetch(request);
      const reader = response.body?.getReader();
      
      if (!reader) {
        return response;
      }

      const stream = new ReadableStream({
        start(controller) {
          function push(): void {
            reader.read().then(({ done, value }) => {
              if (done) {
                controller.close();
                return;
              }
              controller.enqueue(value);
              push();
            }).catch(error => {
              console.error("Stream error:", error);
              controller.error(error);
            });
          }
          push();
        }
      });

      return new Response(stream, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers
      });
    };
  }

  public createCacheFirstInterceptor(cacheName: string): FetchInterceptorHandler {
    return async (request: Request) => {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(request);
      
      if (cached) {
        return cached;
      }
      
      const response = await fetch(request);
      
      if (response.ok) {
        await cache.put(request, response.clone());
      }
      
      return response;
    };
  }

  public createNetworkFirstInterceptor(cacheName: string): FetchInterceptorHandler {
    return async (request: Request) => {
      try {
        const response = await fetch(request);
        
        if (response.ok) {
          const cache = await caches.open(cacheName);
          await cache.put(request, response.clone());
        }
        
        return response;
      } catch (error) {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(request);
        
        if (cached) {
          return cached;
        }
        
        throw error;
      }
    };
  }
}

export type FetchInterceptorHandler = (request: Request) => Promise<Response | null>;