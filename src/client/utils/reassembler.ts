import { Chunker } from "./chunker";

export class Reassembler {
  private chunks: Map<number, Uint8Array>;
  private expectedChunks: number;
  private receivedChunks: Set<number>;
  private fileId: string;
  private onProgressCallback?: (progress: number) => void;
  private onCompleteCallback?: (data: Uint8Array) => void;

  constructor(fileId: string, totalChunks: number) {
    this.fileId = fileId;
    this.expectedChunks = totalChunks;
    this.chunks = new Map();
    this.receivedChunks = new Set();
  }

  public addChunk(chunkIndex: number, data: Uint8Array): boolean {
    if (this.receivedChunks.has(chunkIndex)) {
      return false;
    }
    
    this.chunks.set(chunkIndex, data);
    this.receivedChunks.add(chunkIndex);
    
    this.emitProgress();
    
    if (this.isComplete()) {
      this.complete();
    }
    
    return true;
  }

  public addChunks(chunks: Map<number, Uint8Array>): void {
    for (const [index, data] of chunks) {
      if (!this.receivedChunks.has(index)) {
        this.chunks.set(index, data);
        this.receivedChunks.add(index);
      }
    }
    
    this.emitProgress();
    
    if (this.isComplete()) {
      this.complete();
    }
  }

  public getMissingChunks(): number[] {
    const missing: number[] = [];
    
    for (let i = 0; i < this.expectedChunks; i++) {
      if (!this.receivedChunks.has(i)) {
        missing.push(i);
      }
    }
    
    return missing;
  }

  public isComplete(): boolean {
    return this.receivedChunks.size === this.expectedChunks;
  }

  public getProgress(): number {
    return this.receivedChunks.size / this.expectedChunks;
  }

  public reassemble(): Uint8Array {
    if (!this.isComplete()) {
      throw new Error(`Cannot reassemble: missing ${this.getMissingChunks().length} chunks`);
    }
    
    const chunks: Uint8Array[] = [];
    
    for (let i = 0; i < this.expectedChunks; i++) {
      const chunk = this.chunks.get(i);
      if (!chunk) {
        throw new Error(`Missing chunk ${i}`);
      }
      chunks.push(chunk);
    }
    
    return Chunker.reassemble(chunks);
  }

  public async reassembleStream(): Promise<ReadableStream<Uint8Array>> {
    if (!this.isComplete()) {
      throw new Error(`Cannot reassemble: missing ${this.getMissingChunks().length} chunks`);
    }
    
    const chunks = this.chunks;
    
    return new ReadableStream({
      start(controller) {
        for (let i = 0; i < chunks.size; i++) {
          const chunk = chunks.get(i);
          if (chunk) {
            controller.enqueue(chunk);
          }
        }
        controller.close();
      }
    });
  }

  public getPartialReassembly(): Uint8Array {
    const receivedArray = Array.from(this.chunks.entries())
      .sort((a, b) => a[0] - b[0]);
    
    let expectedOffset = 0;
    const partialChunks: Uint8Array[] = [];
    
    for (const [index, chunk] of receivedArray) {
      if (index === expectedOffset) {
        partialChunks.push(chunk);
        expectedOffset++;
      } else {
        break;
      }
    }
    
    return Chunker.reassemble(partialChunks);
  }

  private emitProgress(): void {
    if (this.onProgressCallback) {
      this.onProgressCallback(this.getProgress());
    }
  }

  private complete(): void {
    if (this.onCompleteCallback) {
      const data = this.reassemble();
      this.onCompleteCallback(data);
    }
  }

  public onProgress(callback: (progress: number) => void): void {
    this.onProgressCallback = callback;
  }

  public onComplete(callback: (data: Uint8Array) => void): void {
    this.onCompleteCallback = callback;
  }

  public reset(): void {
    this.chunks.clear();
    this.receivedChunks.clear();
  }

  public getStats(): ReassemblyStats {
    return {
      fileId: this.fileId,
      totalChunks: this.expectedChunks,
      receivedChunks: this.receivedChunks.size,
      missingChunks: this.getMissingChunks(),
      progress: this.getProgress(),
      isComplete: this.isComplete()
    };
  }
}

export interface ReassemblyStats {
  fileId: string;
  totalChunks: number;
  receivedChunks: number;
  missingChunks: number[];
  progress: number;
  isComplete: boolean;
}