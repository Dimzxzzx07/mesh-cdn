import { MessageEncoder } from "./encoder";

export class MessageDecoder {
  private static instance: MessageDecoder;
  private buffer: Uint8Array;
  private offset: number;

  private constructor() {
    this.buffer = new Uint8Array(0);
    this.offset = 0;
  }

  public static getInstance(): MessageDecoder {
    if (!MessageDecoder.instance) {
      MessageDecoder.instance = new MessageDecoder();
    }
    return MessageDecoder.instance;
  }

  public feed(data: Uint8Array): void {
    const newBuffer = new Uint8Array(this.buffer.length + data.length);
    newBuffer.set(this.buffer);
    newBuffer.set(data, this.buffer.length);
    this.buffer = newBuffer;
  }

  public decode(): any | null {
    if (this.buffer.length < 8) {
      return null;
    }
    
    const encoder = MessageEncoder.getInstance();
    const messageLength = encoder.getMessageLength(this.buffer);
    
    if (this.buffer.length < 8 + messageLength) {
      return null;
    }
    
    const jsonBytes = this.buffer.slice(8, 8 + messageLength);
    const jsonString = new TextDecoder().decode(jsonBytes);
    
    this.buffer = this.buffer.slice(8 + messageLength);
    this.offset = 0;
    
    try {
      return JSON.parse(jsonString);
    } catch {
      return null;
    }
  }

  public decodeBatch(): any[] {
    const messages: any[] = [];
    let message = this.decode();
    
    while (message) {
      messages.push(message);
      message = this.decode();
    }
    
    return messages;
  }

  public decodeBinary(): { metadata: BinaryMetadataDecoded; data: Uint8Array } | null {
    if (this.buffer.length < 12) {
      return null;
    }
    
    const headerView = new DataView(this.buffer.buffer, this.buffer.byteOffset, 12);
    const metadataLength = headerView.getUint32(0, true);
    const dataLength = headerView.getUint32(4, true);
    const type = headerView.getUint32(8, true);
    
    if (this.buffer.length < 12 + metadataLength + dataLength) {
      return null;
    }
    
    const metadataBytes = this.buffer.slice(12, 12 + metadataLength);
    const data = this.buffer.slice(12 + metadataLength, 12 + metadataLength + dataLength);
    const metadata = this.decodeMetadata(metadataBytes);
    metadata.type = type;
    
    this.buffer = this.buffer.slice(12 + metadataLength + dataLength);
    
    return { metadata, data };
  }

  private decodeMetadata(bytes: Uint8Array): BinaryMetadataDecoded {
    const decoder = new TextDecoder();
    const fields: Record<string, string> = {};
    let start = 0;
    
    for (let i = 0; i <= bytes.length; i++) {
      if (i === bytes.length || bytes[i] === 0) {
        if (start < i) {
          const field = decoder.decode(bytes.slice(start, i));
          const colonIndex = field.indexOf(":");
          if (colonIndex > 0) {
            const key = field.substring(0, colonIndex);
            const value = field.substring(colonIndex + 1);
            fields[key] = value;
          }
        }
        start = i + 1;
      }
    }
    
    return {
      type: 0,
      fileId: fields.fileId,
      chunkIndex: fields.chunkIndex ? parseInt(fields.chunkIndex, 10) : undefined,
      requestId: fields.requestId,
      hash: fields.hash
    };
  }

  public decodeCompressed(): Uint8Array | null {
    if (this.buffer.length < 8) {
      return null;
    }
    
    const headerView = new DataView(this.buffer.buffer, this.buffer.byteOffset, 8);
    const originalLength = headerView.getUint32(0, true);
    
    if (this.buffer.length < 8) {
      return null;
    }
    
    const data = this.buffer.slice(8);
    this.buffer = this.buffer.slice(8);
    
    return data;
  }

  public decodeEncrypted(ivLength: number = 12): { iv: Uint8Array; data: Uint8Array } | null {
    if (this.buffer.length < ivLength) {
      return null;
    }
    
    const iv = this.buffer.slice(0, ivLength);
    const data = this.buffer.slice(ivLength);
    
    this.buffer = this.buffer.slice(ivLength);
    
    return { iv, data };
  }

  public hasPending(): boolean {
    return this.buffer.length > 0;
  }

  public clear(): void {
    this.buffer = new Uint8Array(0);
    this.offset = 0;
  }

  public getBufferSize(): number {
    return this.buffer.length;
  }
}

export interface BinaryMetadataDecoded {
  type: number;
  fileId?: string;
  chunkIndex?: number;
  requestId?: string;
  hash?: string;
}