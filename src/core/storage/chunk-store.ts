import { IndexedDBManager } from "./indexed-db";

export class ChunkStore {
  private dbManager: IndexedDBManager;
  private chunkCache: Map<string, Map<number, Uint8Array>>;
  private maxCacheSize: number;
  private currentCacheSize: number;

  constructor(dbManager: IndexedDBManager, maxCacheSize: number = 50 * 1024 * 1024) {
    this.dbManager = dbManager;
    this.chunkCache = new Map();
    this.maxCacheSize = maxCacheSize;
    this.currentCacheSize = 0;
  }

  public async storeChunk(fileId: string, chunkIndex: number, data: Uint8Array): Promise<void> {
    await this.dbManager.saveChunk(fileId, chunkIndex, data, "");
    this.addToCache(fileId, chunkIndex, data);
  }

  public async getChunk(fileId: string, chunkIndex: number): Promise<Uint8Array | null> {
    const cached = this.getFromCache(fileId, chunkIndex);
    if (cached) {
      return cached;
    }

    const chunk = await this.dbManager.getChunk(fileId, chunkIndex);
    if (chunk) {
      this.addToCache(fileId, chunkIndex, chunk);
    }
    
    return chunk;
  }

  public async getAllChunks(fileId: string): Promise<Map<number, Uint8Array>> {
    const result = new Map<number, Uint8Array>();
    
    for (let i = 0; i < 1000; i++) {
      const chunk = await this.getChunk(fileId, i);
      if (!chunk) break;
      result.set(i, chunk);
    }
    
    return result;
  }

  public async hasChunk(fileId: string, chunkIndex: number): Promise<boolean> {
    const chunk = await this.getChunk(fileId, chunkIndex);
    return chunk !== null;
  }

  public async getChunkAvailability(fileId: string, chunkIndices: number[]): Promise<Map<number, boolean>> {
    const availability = new Map<number, boolean>();
    
    for (const index of chunkIndices) {
      const exists = await this.hasChunk(fileId, index);
      availability.set(index, exists);
    }
    
    return availability;
  }

  private addToCache(fileId: string, chunkIndex: number, data: Uint8Array): void {
    if (!this.chunkCache.has(fileId)) {
      this.chunkCache.set(fileId, new Map());
    }

    const fileCache = this.chunkCache.get(fileId)!;
    
    if (fileCache.has(chunkIndex)) {
      const oldData = fileCache.get(chunkIndex)!;
      this.currentCacheSize -= oldData.length;
    }
    
    fileCache.set(chunkIndex, data);
    this.currentCacheSize += data.length;
    
    this.evictCache();
  }

  private getFromCache(fileId: string, chunkIndex: number): Uint8Array | null {
    const fileCache = this.chunkCache.get(fileId);
    return fileCache?.get(chunkIndex) || null;
  }

  private evictCache(): void {
    while (this.currentCacheSize > this.maxCacheSize && this.chunkCache.size > 0) {
      let oldestFile: string | null = null;
      let oldestTimestamp = Infinity;
      
      for (const [fileId, chunks] of this.chunkCache) {
        for (const [, chunk] of chunks) {
          if (chunk.length < oldestTimestamp) {
            oldestTimestamp = chunk.length;
            oldestFile = fileId;
          }
        }
      }
      
      if (oldestFile) {
        const fileCache = this.chunkCache.get(oldestFile)!;
        for (const [index, chunk] of fileCache) {
          this.currentCacheSize -= chunk.length;
          fileCache.delete(index);
          break;
        }
        
        if (fileCache.size === 0) {
          this.chunkCache.delete(oldestFile);
        }
      }
    }
  }

  public async deleteChunk(fileId: string, chunkIndex: number): Promise<void> {
    const fileCache = this.chunkCache.get(fileId);
    if (fileCache && fileCache.has(chunkIndex)) {
      const data = fileCache.get(chunkIndex)!;
      this.currentCacheSize -= data.length;
      fileCache.delete(chunkIndex);
      
      if (fileCache.size === 0) {
        this.chunkCache.delete(fileId);
      }
    }
  }

  public async deleteFile(fileId: string): Promise<void> {
    const fileCache = this.chunkCache.get(fileId);
    if (fileCache) {
      for (const [, data] of fileCache) {
        this.currentCacheSize -= data.length;
      }
      this.chunkCache.delete(fileId);
    }
  }

  public getCacheStats(): { size: number; maxSize: number; utilization: number } {
    return {
      size: this.currentCacheSize,
      maxSize: this.maxCacheSize,
      utilization: (this.currentCacheSize / this.maxCacheSize) * 100
    };
  }

  public clearCache(): void {
    this.chunkCache.clear();
    this.currentCacheSize = 0;
  }
}