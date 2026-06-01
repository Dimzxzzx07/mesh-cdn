export class WorkerManager {
  private static instance: WorkerManager;
  private worker: Worker | null;
  private pendingMessages: Map<string, PromiseResolver>;
  private messageId: number;

  private constructor() {
    this.worker = null;
    this.pendingMessages = new Map();
    this.messageId = 0;
  }

  public static getInstance(): WorkerManager {
    if (!WorkerManager.instance) {
      WorkerManager.instance = new WorkerManager();
    }
    return WorkerManager.instance;
  }

  public async init(workerUrl: string): Promise<void> {
    if (this.worker) {
      this.terminate();
    }

    this.worker = new Worker(workerUrl);
    
    this.worker.onmessage = (event: MessageEvent) => {
      this.handleMessage(event.data);
    };
    
    this.worker.onerror = (error: ErrorEvent) => {
      console.error("Worker error:", error);
      this.rejectPendingMessages(`Worker error: ${error.message}`);
    };
    
    await this.waitForWorkerReady();
  }

  private waitForWorkerReady(): Promise<void> {
    return new Promise((resolve) => {
      const handler = (event: MessageEvent) => {
        if (event.data.type === "READY") {
          this.worker?.removeEventListener("message", handler);
          resolve();
        }
      };
      
      this.worker?.addEventListener("message", handler);
      
      setTimeout(() => {
        this.worker?.removeEventListener("message", handler);
        resolve();
      }, 1000);
    });
  }

  private handleMessage(data: any): void {
    if (data.id && this.pendingMessages.has(data.id)) {
      const resolver = this.pendingMessages.get(data.id)!;
      
      if (data.error) {
        resolver.reject(new Error(data.error));
      } else {
        resolver.resolve(data.result);
      }
      
      this.pendingMessages.delete(data.id);
    }
  }

  public async sendMessage(type: string, payload: any): Promise<any> {
    if (!this.worker) {
      throw new Error("Worker not initialized");
    }

    const id = this.generateMessageId();
    
    return new Promise((resolve, reject) => {
      this.pendingMessages.set(id, { resolve, reject });
      
      this.worker!.postMessage({
        id,
        type,
        payload
      });
      
      setTimeout(() => {
        if (this.pendingMessages.has(id)) {
          this.pendingMessages.delete(id);
          reject(new Error("Worker message timeout"));
        }
      }, 30000);
    });
  }

  public async getChunk(fileId: string, chunkIndex: number): Promise<Uint8Array> {
    return this.sendMessage("GET_CHUNK", { fileId, chunkIndex });
  }

  public async storeChunk(fileId: string, chunkIndex: number, data: Uint8Array): Promise<void> {
    return this.sendMessage("STORE_CHUNK", { fileId, chunkIndex, data });
  }

  public async hasChunk(fileId: string, chunkIndex: number): Promise<boolean> {
    return this.sendMessage("HAS_CHUNK", { fileId, chunkIndex });
  }

  public async getManifest(fileId: string): Promise<any> {
    return this.sendMessage("GET_MANIFEST", { fileId });
  }

  public async storeManifest(manifest: any): Promise<void> {
    return this.sendMessage("STORE_MANIFEST", { manifest });
  }

  public async registerFile(url: string, fileId: string): Promise<void> {
    return this.sendMessage("REGISTER_FILE", { url, fileId });
  }

  public async getPeerList(): Promise<string[]> {
    return this.sendMessage("GET_PEERS", {});
  }

  public async connectToPeer(peerId: string): Promise<boolean> {
    return this.sendMessage("CONNECT_PEER", { peerId });
  }

  public async disconnectPeer(peerId: string): Promise<void> {
    return this.sendMessage("DISCONNECT_PEER", { peerId });
  }

  public async getStats(): Promise<WorkerStats> {
    return this.sendMessage("GET_STATS", {});
  }

  public async clearCache(): Promise<void> {
    return this.sendMessage("CLEAR_CACHE", {});
  }

  private generateMessageId(): string {
    return `${Date.now()}-${this.messageId++}`;
  }

  private rejectPendingMessages(error: string): void {
    for (const [id, resolver] of this.pendingMessages.entries()) {
      resolver.reject(new Error(error));
      this.pendingMessages.delete(id);
    }
  }

  public terminate(): void {
    if (this.worker) {
      this.rejectPendingMessages("Worker terminated");
      this.worker.terminate();
      this.worker = null;
    }
  }

  public isRunning(): boolean {
    return this.worker !== null;
  }
}

interface PromiseResolver {
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
}

interface WorkerStats {
  peers: number;
  chunksCached: number;
  totalBytes: number;
  uptime: number;
}