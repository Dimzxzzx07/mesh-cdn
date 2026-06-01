export class HealthChecker {
  private checks: Map<string, HealthCheck>;
  private interval: NodeJS.Timeout | null;
  private status: HealthStatus;

  constructor() {
    this.checks = new Map();
    this.interval = null;
    this.status = { overall: "unknown", checks: new Map(), lastRun: 0 };
  }

  public registerCheck(name: string, check: HealthCheck): void {
    this.checks.set(name, check);
  }

  public async runAllChecks(): Promise<HealthStatus> {
    const results = new Map<string, CheckResult>();
    let overall: "healthy" | "degraded" | "unhealthy" = "healthy";

    for (const [name, check] of this.checks.entries()) {
      try {
        const result = await check.execute();
        results.set(name, result);
        
        if (result.status === "unhealthy") {
          overall = "unhealthy";
        } else if (result.status === "degraded" && overall !== "unhealthy") {
          overall = "degraded";
        }
      } catch (error) {
        results.set(name, {
          status: "unhealthy",
          message: error instanceof Error ? error.message : "Unknown error",
          details: { error: String(error) },
          timestamp: Date.now()
        });
        overall = "unhealthy";
      }
    }

    this.status = {
      overall,
      checks: results,
      lastRun: Date.now()
    };

    return this.status;
  }

  public getStatus(): HealthStatus {
    return this.status;
  }

  public startAutoCheck(intervalMs: number = 30000): void {
    if (this.interval) {
      clearInterval(this.interval);
    }
    
    this.interval = setInterval(() => {
      this.runAllChecks();
    }, intervalMs);
  }

  public stopAutoCheck(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  public registerDefaultChecks(): void {
    this.registerCheck("memory", {
      execute: async () => {
        const memory = (performance as any).memory;
        if (memory) {
          const usedPercent = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;
          if (usedPercent > 90) {
            return { status: "unhealthy", message: "Memory usage critical", details: { usedPercent }, timestamp: Date.now() };
          } else if (usedPercent > 70) {
            return { status: "degraded", message: "High memory usage", details: { usedPercent }, timestamp: Date.now() };
          }
        }
        return { status: "healthy", message: "Memory OK", details: {}, timestamp: Date.now() };
      }
    });

    this.registerCheck("network", {
      execute: async () => {
        const online = navigator.onLine;
        if (!online) {
          return { status: "unhealthy", message: "No network connection", details: {}, timestamp: Date.now() };
        }
        return { status: "healthy", message: "Network OK", details: {}, timestamp: Date.now() };
      }
    });

    this.registerCheck("storage", {
      execute: async () => {
        if ("storage" in navigator && "estimate" in navigator.storage) {
          const estimate = await navigator.storage.estimate();
          const usedPercent = ((estimate.usage || 0) / (estimate.quota || 1)) * 100;
          if (usedPercent > 95) {
            return { status: "unhealthy", message: "Storage critical", details: { usedPercent }, timestamp: Date.now() };
          } else if (usedPercent > 80) {
            return { status: "degraded", message: "Storage high usage", details: { usedPercent }, timestamp: Date.now() };
          }
        }
        return { status: "healthy", message: "Storage OK", details: {}, timestamp: Date.now() };
      }
    });

    this.registerCheck("webrtc", {
      execute: async () => {
        if (!window.RTCPeerConnection) {
          return { status: "unhealthy", message: "WebRTC not supported", details: {}, timestamp: Date.now() };
        }
        return { status: "healthy", message: "WebRTC supported", details: {}, timestamp: Date.now() };
      }
    });
  }

  public async getHealthReport(): Promise<HealthReport> {
    const status = await this.runAllChecks();
    const uptime = performance.now();
    
    return {
      status: status.overall,
      timestamp: Date.now(),
      uptime: uptime,
      checks: Array.from(status.checks.entries()).map(([name, result]) => ({
        name,
        status: result.status,
        message: result.message,
        details: result.details
      })),
      version: "1.0.0"
    };
  }
}

export interface HealthCheck {
  execute(): Promise<CheckResult>;
}

export interface CheckResult {
  status: "healthy" | "degraded" | "unhealthy";
  message: string;
  details: Record<string, any>;
  timestamp: number;
}

export interface HealthStatus {
  overall: "healthy" | "degraded" | "unhealthy" | "unknown";
  checks: Map<string, CheckResult>;
  lastRun: number;
}

export interface HealthReport {
  status: string;
  timestamp: number;
  uptime: number;
  checks: Array<{
    name: string;
    status: string;
    message: string;
    details: Record<string, any>;
  }>;
  version: string;
}