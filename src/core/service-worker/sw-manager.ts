export class ServiceWorkerManager {
  private static instance: ServiceWorkerManager;
  private registration: ServiceWorkerRegistration | null;
  private isSupported: boolean;

  private constructor() {
    this.registration = null;
    this.isSupported = "serviceWorker" in navigator;
  }

  public static getInstance(): ServiceWorkerManager {
    if (!ServiceWorkerManager.instance) {
      ServiceWorkerManager.instance = new ServiceWorkerManager();
    }
    return ServiceWorkerManager.instance;
  }

  public async register(swUrl: string, scope?: string): Promise<boolean> {
    if (!this.isSupported) {
      console.warn("Service Workers not supported");
      return false;
    }

    try {
      this.registration = await navigator.serviceWorker.register(swUrl, {
        scope: scope || "/",
        type: "classic",
        updateViaCache: "imports"
      });
      
      console.log("Service Worker registered:", this.registration);
      return true;
    } catch (error) {
      console.error("Service Worker registration failed:", error);
      return false;
    }
  }

  public async unregister(): Promise<boolean> {
    if (!this.registration) {
      return false;
    }

    const result = await this.registration.unregister();
    if (result) {
      this.registration = null;
    }
    
    return result;
  }

  public async update(): Promise<boolean> {
    if (!this.registration) {
      return false;
    }

    await this.registration.update();
    return true;
  }

  public async sendMessage(message: any): Promise<void> {
    if (!this.registration || !this.registration.active) {
      throw new Error("No active service worker");
    }

    this.registration.active.postMessage(message);
  }

  public async getWorkerState(): Promise<string> {
    if (!this.registration) {
      return "unregistered";
    }

    const active = this.registration.active;
    const installing = this.registration.installing;
    const waiting = this.registration.waiting;

    if (active) return "active";
    if (waiting) return "waiting";
    if (installing) return "installing";
    return "unknown";
  }

  public async waitForWorker(): Promise<ServiceWorker> {
    if (!this.registration) {
      throw new Error("No registration");
    }

    if (this.registration.active) {
      return this.registration.active;
    }

    return new Promise((resolve) => {
      if (this.registration!.installing) {
        this.registration!.installing.addEventListener("statechange", () => {
          if (this.registration!.active) {
            resolve(this.registration!.active);
          }
        });
      } else if (this.registration!.waiting) {
        this.registration!.waiting.addEventListener("statechange", () => {
          if (this.registration!.active) {
            resolve(this.registration!.active);
          }
        });
      }
    });
  }

  public async bypassCache(): Promise<void> {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
  }

  public async getCacheNames(): Promise<string[]> {
    return caches.keys();
  }

  public async getCacheSize(cacheName: string): Promise<number> {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    let size = 0;
    
    for (const request of keys) {
      const response = await cache.match(request);
      if (response) {
        const blob = await response.blob();
        size += blob.size;
      }
    }
    
    return size;
  }
}