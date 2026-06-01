import { IndexedDBManager } from "./indexed-db";

export interface FileManifest {
  fileId: string;
  url: string;
  totalSize: number;
  totalChunks: number;
  chunkSize: number;
  hash: string;
  chunks: Array<{
    index: number;
    hash: string;
    size: number;
  }>;
  createdAt: number;
  expiresAt: number;
  accessCount: number;
}

export class ManifestStore {
  private dbManager: IndexedDBManager;
  private manifestCache: Map<string, FileManifest>;
  private pendingRequests: Map<string, Promise<FileManifest | null>>;

  constructor(dbManager: IndexedDBManager) {
    this.dbManager = dbManager;
    this.manifestCache = new Map();
    this.pendingRequests = new Map();
  }

  public async saveManifest(manifest: FileManifest): Promise<void> {
    await this.dbManager.saveManifest(manifest.fileId, manifest);
    this.manifestCache.set(manifest.fileId, manifest);
  }

  public async getManifest(fileId: string): Promise<FileManifest | null> {
    if (this.manifestCache.has(fileId)) {
      return this.manifestCache.get(fileId)!;
    }

    if (this.pendingRequests.has(fileId)) {
      return this.pendingRequests.get(fileId)!;
    }

    const promise = this.loadManifest(fileId);
    this.pendingRequests.set(fileId, promise);
    
    try {
      const manifest = await promise;
      return manifest;
    } finally {
      this.pendingRequests.delete(fileId);
    }
  }

  private async loadManifest(fileId: string): Promise<FileManifest | null> {
    const manifest = await this.dbManager.getManifest(fileId);
    
    if (manifest) {
      this.manifestCache.set(fileId, manifest);
      return manifest;
    }
    
    return null;
  }

  public async getManifestByUrl(url: string): Promise<FileManifest | null> {
    const allManifests = await this.getAllManifests();
    return allManifests.find(m => m.url === url) || null;
  }

  public async getAllManifests(): Promise<FileManifest[]> {
    // This would need a getAll method on IndexedDBManager
    return Array.from(this.manifestCache.values());
  }

  public async deleteManifest(fileId: string): Promise<void> {
    this.manifestCache.delete(fileId);
    // Would need delete method on IndexedDBManager
  }

  public async updateAccessCount(fileId: string): Promise<void> {
    const manifest = await this.getManifest(fileId);
    if (manifest) {
      manifest.accessCount++;
      await this.saveManifest(manifest);
    }
  }

  public async getExpiredManifests(now: number = Date.now()): Promise<FileManifest[]> {
    const allManifests = await this.getAllManifests();
    return allManifests.filter(m => m.expiresAt < now);
  }

  public async cleanupExpired(): Promise<number> {
    const expired = await this.getExpiredManifests();
    
    for (const manifest of expired) {
      await this.deleteManifest(manifest.fileId);
    }
    
    return expired.length;
  }

  public async getMostAccessed(limit: number = 10): Promise<FileManifest[]> {
    const allManifests = await this.getAllManifests();
    return allManifests
      .sort((a, b) => b.accessCount - a.accessCount)
      .slice(0, limit);
  }

  public async getTotalStorage(): Promise<number> {
    const allManifests = await this.getAllManifests();
    return allManifests.reduce((total, m) => total + m.totalSize, 0);
  }

  public validateManifest(manifest: FileManifest): boolean {
    if (!manifest.fileId || !manifest.url) return false;
    if (manifest.totalSize <= 0 || manifest.totalSize > 1073741824) return false;
    if (manifest.totalChunks <= 0 || manifest.totalChunks > 65536) return false;
    if (manifest.chunkSize < 1024 || manifest.chunkSize > 65536) return false;
    if (!manifest.hash || manifest.hash.length !== 64) return false;
    if (manifest.chunks.length !== manifest.totalChunks) return false;
    
    let totalChunkSize = 0;
    for (const chunk of manifest.chunks) {
      if (chunk.index < 0 || chunk.index >= manifest.totalChunks) return false;
      if (!chunk.hash || chunk.hash.length !== 64) return false;
      if (chunk.size <= 0 || chunk.size > manifest.chunkSize) return false;
      totalChunkSize += chunk.size;
    }
    
    return Math.abs(totalChunkSize - manifest.totalSize) < manifest.totalSize * 0.01;
  }
}