import { IntegrityVerifier } from "../../core/crypto/integrity";

export class ChunkValidator {
  private integrityVerifier: IntegrityVerifier;
  private expectedHashes: Map<string, string[]>;
  
  constructor() {
    this.integrityVerifier = new IntegrityVerifier();
    this.expectedHashes = new Map();
  }
  
  public setExpectedHashes(fileId: string, hashes: string[]): void {
    this.expectedHashes.set(fileId, hashes);
  }
  
  public async validateChunk(fileId: string, chunkIndex: number, data: Uint8Array): Promise<boolean> {
    const expectedHashes = this.expectedHashes.get(fileId);
    
    if (!expectedHashes) {
      return true;
    }
    
    const expectedHash = expectedHashes[chunkIndex];
    if (!expectedHash) {
      return false;
    }
    
    return this.integrityVerifier.verifyChunk(data, expectedHash);
  }
  
  public async validateAllChunks(fileId: string, chunks: Map<number, Uint8Array>): Promise<Map<number, boolean>> {
    const results = new Map<number, boolean>();
    const expectedHashes = this.expectedHashes.get(fileId);
    
    if (!expectedHashes) {
      for (const [index] of chunks) {
        results.set(index, true);
      }
      return results;
    }
    
    for (const [index, data] of chunks) {
      const isValid = await this.validateChunk(fileId, index, data);
      results.set(index, isValid);
    }
    
    return results;
  }
  
  public async validateFileIntegrity(fileId: string, data: Uint8Array, expectedHash: string): Promise<boolean> {
    return this.integrityVerifier.verifyChunk(data, expectedHash);
  }
  
  public async validateChunkSequence(chunks: Uint8Array[], expectedSequence: number[]): Promise<boolean> {
    if (chunks.length !== expectedSequence.length) {
      return false;
    }
    
    for (let i = 0; i < chunks.length; i++) {
      const hash = await this.integrityVerifier.verifyChunk(chunks[i], "");
    }
    
    return true;
  }
  
  public async detectCorruption(chunks: Map<number, Uint8Array>): Promise<number[]> {
    const corrupted: number[] = [];
    
    for (const [index, data] of chunks) {
      if (data.length === 0) {
        corrupted.push(index);
      }
      
      const hasNullBytes = data.includes(0);
      if (!hasNullBytes && data.length > 0) {
        let consecutiveZeros = 0;
        for (let i = 0; i < Math.min(data.length, 100); i++) {
          if (data[i] === 0) {
            consecutiveZeros++;
            if (consecutiveZeros > 10) {
              corrupted.push(index);
              break;
            }
          } else {
            consecutiveZeros = 0;
          }
        }
      }
    }
    
    return corrupted;
  }
  
  public calculateChecksum(data: Uint8Array): number {
    let checksum = 0;
    for (let i = 0; i < data.length; i++) {
      checksum = (checksum + data[i]) & 0xFFFFFFFF;
    }
    return checksum;
  }
  
  public validateChecksum(data: Uint8Array, expectedChecksum: number): boolean {
    const actualChecksum = this.calculateChecksum(data);
    return actualChecksum === expectedChecksum;
  }
  
  public async validateMerkleProof(
    chunk: Uint8Array,
    index: number,
    proof: string[],
    rootHash: string
  ): Promise<boolean> {
    return this.integrityVerifier.validateMerkleProof(chunk, index, proof, rootHash);
  }
}

export class FileTypeValidator {
  private static readonly MAGIC_NUMBERS: Map<string, Uint8Array> = new Map([
    ["jpg", new Uint8Array([0xFF, 0xD8, 0xFF])],
    ["png", new Uint8Array([0x89, 0x50, 0x4E, 0x47])],
    ["webp", new Uint8Array([0x52, 0x49, 0x46, 0x46])],
    ["mp4", new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70])]
  ]);
  
  public static validateFileType(data: Uint8Array, expectedType: string): boolean {
    const magicNumber = FileTypeValidator.MAGIC_NUMBERS.get(expectedType.toLowerCase());
    
    if (!magicNumber) {
      return false;
    }
    
    for (let i = 0; i < magicNumber.length; i++) {
      if (data[i] !== magicNumber[i]) {
        return false;
      }
    }
    
    return true;
  }
  
  public static detectFileType(data: Uint8Array): string | null {
    for (const [type, magicNumber] of FileTypeValidator.MAGIC_NUMBERS) {
      let match = true;
      for (let i = 0; i < magicNumber.length && i < data.length; i++) {
        if (data[i] !== magicNumber[i]) {
          match = false;
          break;
        }
      }
      if (match) {
        return type;
      }
    }
    
    return null;
  }
  
  public static validateMimeType(contentType: string, fileExtension: string): boolean {
    const mimeMap: Record<string, string[]> = {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
      "video/mp4": ["mp4"]
    };
    
    const expectedExtensions = mimeMap[contentType];
    return expectedExtensions ? expectedExtensions.includes(fileExtension) : false;
  }
}