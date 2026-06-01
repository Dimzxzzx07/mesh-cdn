export class MetricsCollector {
  private static instance: MetricsCollector;
  private metrics: Map<string, MetricValue>;
  private history: Map<string, MetricValue[]>;
  private maxHistorySize: number;

  private constructor() {
    this.metrics = new Map();
    this.history = new Map();
    this.maxHistorySize = 1000;
  }

  public static getInstance(): MetricsCollector {
    if (!MetricsCollector.instance) {
      MetricsCollector.instance = new MetricsCollector();
    }
    return MetricsCollector.instance;
  }

  public recordLatency(name: string, durationMs: number): void {
    this.updateMetric(`${name}_latency`, {
      value: durationMs,
      type: "latency",
      timestamp: Date.now(),
      unit: "ms"
    });
  }

  public recordThroughput(name: string, bytesPerSecond: number): void {
    this.updateMetric(`${name}_throughput`, {
      value: bytesPerSecond,
      type: "throughput",
      timestamp: Date.now(),
      unit: "bps"
    });
  }

  public recordError(name: string, error: string): void {
    this.updateMetric(`${name}_error`, {
      value: 1,
      type: "counter",
      timestamp: Date.now(),
      unit: "count",
      metadata: { error }
    });
  }

  public recordCacheHit(cacheName: string): void {
    this.incrementCounter(`${cacheName}_hits`);
  }

  public recordCacheMiss(cacheName: string): void {
    this.incrementCounter(`${cacheName}_misses`);
  }

  public recordPeerConnection(peerId: string): void {
    this.incrementCounter("peer_connections_total");
    this.updateMetric(`peer_${peerId}_connected`, {
      value: 1,
      type: "state",
      timestamp: Date.now(),
      unit: "boolean"
    });
  }

  public recordPeerDisconnection(peerId: string): void {
    this.incrementCounter("peer_disconnections_total");
    this.updateMetric(`peer_${peerId}_connected`, {
      value: 0,
      type: "state",
      timestamp: Date.now(),
      unit: "boolean"
    });
  }

  public recordChunkTransfer(fileId: string, chunkIndex: number, size: number, durationMs: number): void {
    this.recordThroughput(`chunk_${fileId}`, (size / durationMs) * 1000);
    this.incrementCounter("chunks_transferred_total");
    this.updateMetric("total_bandwidth_used", {
      value: size,
      type: "counter",
      timestamp: Date.now(),
      unit: "bytes"
    });
  }

  private incrementCounter(name: string): void {
    const current = this.metrics.get(name);
    const newValue = current ? (current.value as number) + 1 : 1;
    
    this.updateMetric(name, {
      value: newValue,
      type: "counter",
      timestamp: Date.now(),
      unit: "count"
    });
  }

  private updateMetric(name: string, metric: MetricValue): void {
    this.metrics.set(name, metric);
    
    if (!this.history.has(name)) {
      this.history.set(name, []);
    }
    
    const historyEntry = this.history.get(name)!;
    historyEntry.push(metric);
    
    if (historyEntry.length > this.maxHistorySize) {
      historyEntry.shift();
    }
  }

  public getMetric(name: string): MetricValue | undefined {
    return this.metrics.get(name);
  }

  public getMetricHistory(name: string): MetricValue[] {
    return this.history.get(name) || [];
  }

  public getAllMetrics(): Map<string, MetricValue> {
    return new Map(this.metrics);
  }

  public getAverageLatency(name: string): number {
    const history = this.getMetricHistory(`${name}_latency`);
    if (history.length === 0) return 0;
    
    const sum = history.reduce((acc, m) => acc + (m.value as number), 0);
    return sum / history.length;
  }

  public getPercentileLatency(name: string, percentile: number): number {
    const history = this.getMetricHistory(`${name}_latency`);
    if (history.length === 0) return 0;
    
    const values = history.map(m => m.value as number).sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * values.length) - 1;
    return values[Math.max(0, index)];
  }

  public getCacheHitRate(cacheName: string): number {
    const hits = this.getMetric(`${cacheName}_hits`)?.value as number || 0;
    const misses = this.getMetric(`${cacheName}_misses`)?.value as number || 0;
    const total = hits + misses;
    
    return total === 0 ? 0 : hits / total;
  }

  public reset(): void {
    this.metrics.clear();
    this.history.clear();
  }

  public export(): string {
    const data = {
      metrics: Array.from(this.metrics.entries()),
      timestamp: Date.now(),
      version: "1.0"
    };
    
    return JSON.stringify(data, null, 2);
  }

  public import(jsonData: string): void {
    try {
      const data = JSON.parse(jsonData);
      if (data.metrics) {
        for (const [name, metric] of data.metrics) {
          this.metrics.set(name, metric);
        }
      }
    } catch (error) {
      console.error("Failed to import metrics:", error);
    }
  }
}

interface MetricValue {
  value: number | string | boolean;
  type: "counter" | "gauge" | "latency" | "throughput" | "state" | "histogram";
  timestamp: number;
  unit: string;
  metadata?: Record<string, any>;
}