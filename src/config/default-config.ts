import { MeshCDNConfig } from "../types/config-types";

export const DEFAULT_CONFIG: MeshCDNConfig = {
  signalingUrl: "wss://signaling.meshcdn.com",
  tracker: true,
  maxPeers: 10,
  chunkSize: 16384,
  encryptionEnabled: true,
  compressionEnabled: true,
  stunServers: [
    "stun:stun.l.google.com:19302",
    "stun:stun1.l.google.com:19302",
    "stun:stun2.l.google.com:19302",
    "stun:stun3.l.google.com:19302",
    "stun:stun4.l.google.com:19302"
  ],
  turnServers: [],
  cacheSize: 500 * 1024 * 1024,
  cacheExpiry: 7 * 24 * 60 * 60 * 1000,
  retryAttempts: 3,
  timeoutMs: 30000,
  enableMetrics: true,
  debugMode: false,
  allowedFileTypes: ["jpg", "jpeg", "png", "webp", "mp4"],
  maxFileSize: 100 * 1024 * 1024,
  integrityCheck: true,
  poisoningProtection: true,
  bandwidthLimit: 10 * 1024 * 1024,
  priorityStrategy: "speed"
};

export const DEFAULT_SIGNALING_CONFIG = {
  port: 8080,
  host: "0.0.0.0",
  ssl: false,
  maxConnections: 10000,
  heartbeatInterval: 30000,
  rateLimit: {
    windowMs: 60000,
    maxRequests: 100
  },
  messageLimit: {
    perSecond: 50,
    perMinute: 500
  }
};

export const DEFAULT_WORKER_CONFIG = {
  cacheName: "mesh-cdn-v1",
  maxChunksInMemory: 100,
  backgroundSync: true,
  offlineSupport: true,
  prefetchEnabled: true,
  prefetchThreshold: 0.7
};

export const DEFAULT_WEBRTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ],
  iceCandidatePoolSize: 10,
  bundlePolicy: "max-bundle",
  rtcpMuxPolicy: "require",
  iceTransportPolicy: "all"
};

export const DEFAULT_RETRY_CONFIG = {
  maxAttempts: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 2,
  jitter: true
};

export const DEFAULT_MONITORING_CONFIG = {
  metricsEnabled: true,
  metricsInterval: 60000,
  healthCheckInterval: 30000,
  logLevel: "info",
  logRetention: 7
};