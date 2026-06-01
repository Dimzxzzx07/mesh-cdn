export class RateLimiter {
  private limits: Map<string, RateLimitEntry>;
  private windowMs: number;
  private maxRequests: number;
  
  constructor(windowMs: number = 60000, maxRequests: number = 60) {
    this.limits = new Map();
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }
  
  public checkLimit(ip: string): boolean {
    const now = Date.now();
    const entry = this.limits.get(ip);
    
    if (!entry) {
      this.limits.set(ip, {
        count: 1,
        resetTime: now + this.windowMs
      });
      return true;
    }
    
    if (now > entry.resetTime) {
      entry.count = 1;
      entry.resetTime = now + this.windowMs;
      return true;
    }
    
    if (entry.count >= this.maxRequests) {
      return false;
    }
    
    entry.count++;
    return true;
  }
  
  public getRemainingRequests(ip: string): number {
    const entry = this.limits.get(ip);
    if (!entry) {
      return this.maxRequests;
    }
    
    const now = Date.now();
    if (now > entry.resetTime) {
      return this.maxRequests;
    }
    
    return Math.max(0, this.maxRequests - entry.count);
  }
  
  public getResetTime(ip: string): number {
    const entry = this.limits.get(ip);
    return entry ? entry.resetTime : Date.now() + this.windowMs;
  }
  
  public clearLimit(ip: string): void {
    this.limits.delete(ip);
  }
  
  public clearAll(): void {
    this.limits.clear();
  }
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}