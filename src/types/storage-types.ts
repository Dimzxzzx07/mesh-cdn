export interface StorageEntry {
  key: string;
  value: Uint8Array;
  metadata: EntryMetadata;
  timestamp: number;
  expiresAt: number;
  size: number;
}

export interface EntryMetadata {
  contentType: string;
  fileId?: string;
  chunkIndex?: number;
  hash?: string;
  compressed: boolean;
  encrypted: boolean;
  originalSize: number;
  version: number;
}

export interface CacheStats {
  totalEntries: number;
  totalSize: number;
  maxSize: number;
  hitCount: number;
  missCount: number;
  evictionCount: number;
  hitRate: number;
  utilization: number;
}

export interface StorageQuota {
  usage: number;
  quota: number;
  percentage: number;
  isPersistent: boolean;
}

export interface ChunkMetadata {
  fileId: string;
  chunkIndex: number;
  offset: number;
  size: number;
  hash: string;
  timestamp: number;
  lastAccessed: number;
  accessCount: number;
  priority: number;
}

export interface FileMetadata {
  fileId: string;
  url: string;
  totalSize: number;
  totalChunks: number;
  chunkSize: number;
  hash: string;
  mimeType: string;
  createdAt: number;
  expiresAt: number;
  lastAccessed: number;
  accessCount: number;
  downloadCount: number;
  uploadCount: number;
  verified: boolean;
}

export interface StorageBackend {
  name: string;
  type: "memory" | "indexeddb" | "cachestorage" | "filesystem";
  maxSize: number;
  currentSize: number;
  isPersistent: boolean;
  supportsCompression: boolean;
  supportsEncryption: boolean;
}

export interface StorageStrategy {
  name: string;
  ttl: number;
  maxSize: number;
  evictionPolicy: "lru" | "lfu" | "fifo" | "random";
  compressionEnabled: boolean;
  encryptionEnabled: boolean;
  priorityLevels: number;
}

export interface StorageEvent {
  type: "add" | "update" | "delete" | "evict" | "expire";
  key: string;
  size: number;
  timestamp: number;
  reason?: string;
}