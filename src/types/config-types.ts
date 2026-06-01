export interface MeshCDNConfig {
  signalingUrl: string;
  tracker: boolean;
  maxPeers: number;
  chunkSize: number;
  encryptionEnabled: boolean;
  compressionEnabled: boolean;
  stunServers: string[];
  turnServers: TurnServerConfig[];
  cacheSize: number;
  cacheExpiry: number;
  retryAttempts: number;
  timeoutMs: number;
  enableMetrics: boolean;
  debugMode: boolean;
  allowedFileTypes: string[];
  maxFileSize: number;
  integrityCheck: boolean;
  poisoningProtection: boolean;
  bandwidthLimit: number;
  priorityStrategy: "speed" | "availability" | "distance";
}

export interface TurnServerConfig {
  urls: string;
  username: string;
  credential: string;
  credentialType?: "password" | "oauth";
}

export interface SignalingConfig {
  port: number;
  host: string;
  ssl: boolean;
  sslKey?: string;
  sslCert?: string;
  maxConnections: number;
  heartbeatInterval: number;
  connectionTimeout: number;
  rateLimit: RateLimitConfig;
}

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  messageLimit: number;
}

export interface ChunkMetadata {
  fileId: string;
  chunkIndex: number;
  offset: number;
  size: number;
  hash: string;
  timestamp: number;
  peerId: string;
  ttl: number;
}

export interface FileManifest {
  url: string;
  fileId: string;
  totalSize: number;
  totalChunks: number;
  chunkSize: number;
  hash: string;
  chunks: ChunkMetadata[];
  expiresAt: number;
  origin: string;
}

export interface PeerInfo {
  peerId: string;
  connection: any;
  latency: number;
  lastSeen: number;
  bandwidth: number;
  files: Set<string>;
  chunks: Map<string, number[]>;
  natType: string;
  location?: string;
}