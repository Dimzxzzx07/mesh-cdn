export class Chunker {
  private static readonly DEFAULT_CHUNK_SIZE = 16384;
  
  public static chunk(data: Uint8Array, chunkSize: number = Chunker.DEFAULT_CHUNK_SIZE): Uint8Array[] {
    const chunks: Uint8Array[] = [];
    const totalChunks = Math.ceil(data.length / chunkSize);
    
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, data.length);
      const chunk = data.slice(start, end);
      chunks.push(chunk);
    }
    
    return chunks;
  }
  
  public static async chunkStream(
    stream: ReadableStream<Uint8Array>,
    chunkSize: number = Chunker.DEFAULT_CHUNK_SIZE
  ): Promise<Uint8Array[]> {
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let buffer = new Uint8Array(0);
    
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        if (buffer.length > 0) {
          chunks.push(buffer);
        }
        break;
      }
      
      const combined = new Uint8Array(buffer.length + value.length);
      combined.set(buffer);
      combined.set(value, buffer.length);
      buffer = combined;
      
      while (buffer.length >= chunkSize) {
        const chunk = buffer.slice(0, chunkSize);
        chunks.push(chunk);
        buffer = buffer.slice(chunkSize);
      }
    }
    
    return chunks;
  }
  
  public static reassemble(chunks: Uint8Array[]): Uint8Array {
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return result;
  }
  
  public static async reassembleStream(chunks: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
    const collected: Uint8Array[] = [];
    let totalLength = 0;
    
    for await (const chunk of chunks) {
      collected.push(chunk);
      totalLength += chunk.length;
    }
    
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const chunk of collected) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return result;
  }
  
  public static getChunkMetadata(data: Uint8Array, chunkSize: number): ChunkMetadata {
    const totalChunks = Math.ceil(data.length / chunkSize);
    const chunks: ChunkInfo[] = [];
    
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, data.length);
      chunks.push({
        index: i,
        start,
        end,
        size: end - start
      });
    }
    
    return {
      totalSize: data.length,
      totalChunks,
      chunkSize,
      chunks
    };
  }
  
  public static async* createChunkGenerator(
    data: Uint8Array,
    chunkSize: number = Chunker.DEFAULT_CHUNK_SIZE
  ): AsyncGenerator<Uint8Array> {
    const totalChunks = Math.ceil(data.length / chunkSize);
    
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, data.length);
      yield data.slice(start, end);
    }
  }
  
  public static async* createStreamChunkGenerator(
    stream: ReadableStream<Uint8Array>,
    chunkSize: number = Chunker.DEFAULT_CHUNK_SIZE
  ): AsyncGenerator<Uint8Array> {
    const reader = stream.getReader();
    let buffer = new Uint8Array(0);
    
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        if (buffer.length > 0) {
          yield buffer;
        }
        break;
      }
      
      const combined = new Uint8Array(buffer.length + value.length);
      combined.set(buffer);
      combined.set(value, buffer.length);
      buffer = combined;
      
      while (buffer.length >= chunkSize) {
        yield buffer.slice(0, chunkSize);
        buffer = buffer.slice(chunkSize);
      }
    }
  }
  
  public static calculateOptimalChunkSize(fileSize: number): number {
    if (fileSize < 1024 * 1024) {
      return 8192;
    } else if (fileSize < 10 * 1024 * 1024) {
      return 16384;
    } else if (fileSize < 50 * 1024 * 1024) {
      return 32768;
    } else {
      return 65536;
    }
  }
}

export interface ChunkMetadata {
  totalSize: number;
  totalChunks: number;
  chunkSize: number;
  chunks: ChunkInfo[];
}

export interface ChunkInfo {
  index: number;
  start: number;
  end: number;
  size: number;
}