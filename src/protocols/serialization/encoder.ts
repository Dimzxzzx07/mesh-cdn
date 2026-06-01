export class MessageEncoder {
  private static instance: MessageEncoder;

  private constructor() {}

  public static getInstance(): MessageEncoder {
    if (!MessageEncoder.instance) {
      MessageEncoder.instance = new MessageEncoder();
    }
    return MessageEncoder.instance;
  }

  public encode(message: any): Uint8Array {
    const jsonString = JSON.stringify(message);
    const jsonBytes = new TextEncoder().encode(jsonString);
    
    const header = new ArrayBuffer(8);
    const headerView = new DataView(header);
    headerView.setUint32(0, jsonBytes.length, true);
    headerView.setUint32(4, message.type || 0, true);
    
    const result = new Uint8Array(8 + jsonBytes.length);
    result.set(new Uint8Array(header), 0);
    result.set(jsonBytes, 8);
    
    return result;
  }

  public encodeBinary(data: Uint8Array, metadata: BinaryMetadata): Uint8Array {
    const metadataBytes = this.encodeMetadata(metadata);
    const header = new ArrayBuffer(12);
    const headerView = new DataView(header);
    headerView.setUint32(0, metadataBytes.length, true);
    headerView.setUint32(4, data.length, true);
    headerView.setUint32(8, metadata.type, true);
    
    const result = new Uint8Array(12 + metadataBytes.length + data.length);
    result.set(new Uint8Array(header), 0);
    result.set(metadataBytes, 12);
    result.set(data, 12 + metadataBytes.length);
    
    return result;
  }

  private encodeMetadata(metadata: BinaryMetadata): Uint8Array {
    const encoder = new TextEncoder();
    const fields: Uint8Array[] = [];
    
    if (metadata.fileId) {
      fields.push(encoder.encode(`fileId:${metadata.fileId}`));
    }
    if (metadata.chunkIndex !== undefined) {
      fields.push(encoder.encode(`chunkIndex:${metadata.chunkIndex}`));
    }
    if (metadata.requestId) {
      fields.push(encoder.encode(`requestId:${metadata.requestId}`));
    }
    if (metadata.hash) {
      fields.push(encoder.encode(`hash:${metadata.hash}`));
    }
    
    const separator = new Uint8Array([0]);
    const result = new Uint8Array(fields.reduce((sum, f) => sum + f.length + 1, 0));
    let offset = 0;
    
    for (const field of fields) {
      result.set(field, offset);
      offset += field.length;
      result.set(separator, offset);
      offset += 1;
    }
    
    return result;
  }

  public encodeBatch(messages: any[]): Uint8Array {
    const encoded = messages.map(m => this.encode(m));
    const totalLength = encoded.reduce((sum, e) => sum + e.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const enc of encoded) {
      result.set(enc, offset);
      offset += enc.length;
    }
    
    return result;
  }

  public encodeCompressed(data: Uint8Array, compressionLevel: number = 6): Uint8Array {
    const header = new ArrayBuffer(8);
    const headerView = new DataView(header);
    headerView.setUint32(0, data.length, true);
    headerView.setUint32(4, compressionLevel, true);
    
    const result = new Uint8Array(8 + data.length);
    result.set(new Uint8Array(header), 0);
    result.set(data, 8);
    
    return result;
  }

  public encodeEncrypted(data: Uint8Array, iv: Uint8Array): Uint8Array {
    const result = new Uint8Array(iv.length + data.length);
    result.set(iv, 0);
    result.set(data, iv.length);
    return result;
  }

  public getMessageType(data: Uint8Array): number {
    if (data.length < 8) return 0;
    const headerView = new DataView(data.buffer, data.byteOffset, 8);
    return headerView.getUint32(4, true);
  }

  public getMessageLength(data: Uint8Array): number {
    if (data.length < 8) return 0;
    const headerView = new DataView(data.buffer, data.byteOffset, 8);
    return headerView.getUint32(0, true);
  }
}

export interface BinaryMetadata {
  type: number;
  fileId?: string;
  chunkIndex?: number;
  requestId?: string;
  hash?: string;
}