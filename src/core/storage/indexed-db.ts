export class IndexedDBManager {
  private dbName: string;
  private dbVersion: number;
  private db: IDBDatabase | null;
  private stores: Map<string, IDBObjectStore>;
  
  constructor(dbName: string = "MeshCDN", dbVersion: number = 1) {
    this.dbName = dbName;
    this.dbVersion = dbVersion;
    this.db = null;
    this.stores = new Map();
  }
  
  public async open(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);
      
      request.onerror = () => {
        reject(request.error);
      };
      
      request.onsuccess = () => {
        this.db = request.result;
        this.setupStores();
        resolve();
      };
      
      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;
        this.createObjectStores(db);
      };
    });
  }
  
  private createObjectStores(db: IDBDatabase): void {
    if (!db.objectStoreNames.contains("files")) {
      const fileStore = db.createObjectStore("files", { keyPath: "url" });
      fileStore.createIndex("byTimestamp", "timestamp", { unique: false });
      fileStore.createIndex("byExpiry", "expiresAt", { unique: false });
      fileStore.createIndex("bySize", "size", { unique: false });
    }
    
    if (!db.objectStoreNames.contains("chunks")) {
      const chunkStore = db.createObjectStore("chunks", { keyPath: ["fileId", "chunkIndex"] });
      chunkStore.createIndex("byFileId", "fileId", { unique: false });
      chunkStore.createIndex("byHash", "hash", { unique: false });
      chunkStore.createIndex("byTimestamp", "timestamp", { unique: false });
    }
    
    if (!db.objectStoreNames.contains("manifest")) {
      const manifestStore = db.createObjectStore("manifest", { keyPath: "fileId" });
      manifestStore.createIndex("byUrl", "url", { unique: false });
      manifestStore.createIndex("byExpiry", "expiresAt", { unique: false });
    }
    
    if (!db.objectStoreNames.contains("metadata")) {
      const metadataStore = db.createObjectStore("metadata", { keyPath: "key" });
      metadataStore.createIndex("byCategory", "category", { unique: false });
    }
    
    if (!db.objectStoreNames.contains("queue")) {
      const queueStore = db.createObjectStore("queue", { keyPath: "id", autoIncrement: true });
      queueStore.createIndex("byStatus", "status", { unique: false });
      queueStore.createIndex("byPriority", "priority", { unique: false });
    }
  }
  
  private setupStores(): void {
    if (!this.db) return;
    
    const storeNames = ["files", "chunks", "manifest", "metadata", "queue"];
    for (const name of storeNames) {
      const transaction = this.db.transaction([name], "readonly");
      const store = transaction.objectStore(name);
      this.stores.set(name, store);
    }
  }
  
  public async saveFile(url: string, data: Uint8Array, metadata: any): Promise<void> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["files"], "readwrite");
      const store = transaction.objectStore("files");
      
      const fileRecord = {
        url: url,
        data: data,
        size: data.length,
        timestamp: Date.now(),
        expiresAt: metadata.expiresAt || Date.now() + 7 * 24 * 60 * 60 * 1000,
        contentType: metadata.contentType,
        hash: metadata.hash,
        accessCount: 0,
        lastAccessed: Date.now()
      };
      
      const request = store.put(fileRecord);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async getFile(url: string): Promise<Uint8Array | null> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["files"], "readonly");
      const store = transaction.objectStore("files");
      const request = store.get(url);
      
      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          result.accessCount++;
          result.lastAccessed = Date.now();
          this.updateFileAccess(url, result.accessCount, result.lastAccessed);
          resolve(result.data);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  private async updateFileAccess(url: string, accessCount: number, lastAccessed: number): Promise<void> {
    if (!this.db) return;
    
    const transaction = this.db!.transaction(["files"], "readwrite");
    const store = transaction.objectStore("files");
    const request = store.get(url);
    
    request.onsuccess = () => {
      const record = request.result;
      if (record) {
        record.accessCount = accessCount;
        record.lastAccessed = lastAccessed;
        store.put(record);
      }
    };
  }
  
  public async saveChunk(fileId: string, chunkIndex: number, data: Uint8Array, hash: string): Promise<void> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["chunks"], "readwrite");
      const store = transaction.objectStore("chunks");
      
      const chunkRecord = {
        fileId: fileId,
        chunkIndex: chunkIndex,
        data: data,
        hash: hash,
        size: data.length,
        timestamp: Date.now()
      };
      
      const request = store.put(chunkRecord);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async getChunk(fileId: string, chunkIndex: number): Promise<Uint8Array | null> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["chunks"], "readonly");
      const store = transaction.objectStore("chunks");
      const request = store.get([fileId, chunkIndex]);
      
      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.data : null);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async getAllChunks(fileId: string): Promise<Map<number, Uint8Array>> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["chunks"], "readonly");
      const store = transaction.objectStore("chunks");
      const index = store.index("byFileId");
      const request = index.getAll(fileId);
      
      request.onsuccess = () => {
        const chunks = new Map<number, Uint8Array>();
        for (const record of request.result) {
          chunks.set(record.chunkIndex, record.data);
        }
        resolve(chunks);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async saveManifest(fileId: string, manifest: any): Promise<void> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["manifest"], "readwrite");
      const store = transaction.objectStore("manifest");
      
      const manifestRecord = {
        fileId: fileId,
        ...manifest,
        savedAt: Date.now()
      };
      
      const request = store.put(manifestRecord);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async getManifest(fileId: string): Promise<any | null> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["manifest"], "readonly");
      const store = transaction.objectStore("manifest");
      const request = store.get(fileId);
      
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async deleteExpiredFiles(): Promise<number> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(["files"], "readwrite");
      const store = transaction.objectStore("files");
      const index = store.index("byExpiry");
      const now = Date.now();
      const request = index.openCursor(IDBKeyRange.upperBound(now));
      
      let deletedCount = 0;
      
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          cursor.delete();
          deletedCount++;
          cursor.continue();
        } else {
          resolve(deletedCount);
        }
      };
      
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
  
  public async getStorageUsage(): Promise<number> {
    if (!this.db) {
      return 0;
    }
    
    if ("storage" in navigator && "estimate" in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    }
    
    return 0;
  }
  
  public async clear(): Promise<void> {
    if (!this.db) {
      throw new Error("Database not opened");
    }
    
    const storeNames = ["files", "chunks", "manifest", "metadata", "queue"];
    
    for (const storeName of storeNames) {
      await new Promise((resolve, reject) => {
        const transaction = this.db!.transaction([storeName], "readwrite");
        const store = transaction.objectStore(storeName);
        const request = store.clear();
        
        request.onsuccess = () => {
          resolve(null);
        };
        
        request.onerror = () => {
          reject(request.error);
        };
      });
    }
  }
  
  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}