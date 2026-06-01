export enum ChunkMessageType {
  CHUNK_REQUEST = 0x10,
  CHUNK_RESPONSE = 0x11,
  CHUNK_DATA = 0x12,
  CHUNK_ACK = 0x13,
  CHUNK_NACK = 0x14,
  CHUNK_RETRANSMIT = 0x15,
  CHUNK_COMPLETE = 0x16,
  CHUNK_CANCEL = 0x17,
  CHUNK_STATUS = 0x18
}

export interface ChunkRequestMessage {
  type: ChunkMessageType.CHUNK_REQUEST;
  requestId: string;
  fileId: string;
  chunkIndex: number;
  priority: number;
  timestamp: number;
}

export interface ChunkResponseMessage {
  type: ChunkMessageType.CHUNK_RESPONSE;
  requestId: string;
  fileId: string;
  chunkIndex: number;
  status: "ok" | "not_found" | "error";
  errorMessage?: string;
}

export interface ChunkDataMessage {
  type: ChunkMessageType.CHUNK_DATA;
  requestId: string;
  fileId: string;
  chunkIndex: number;
  totalChunks: number;
  offset: number;
  data: Uint8Array;
  hash: string;
  compressed: boolean;
  encrypted: boolean;
}

export interface ChunkAckMessage {
  type: ChunkMessageType.CHUNK_ACK;
  requestId: string;
  fileId: string;
  chunkIndex: number;
  receivedSize: number;
  timestamp: number;
}

export interface ChunkNackMessage {
  type: ChunkMessageType.CHUNK_NACK;
  requestId: string;
  fileId: string;
  chunkIndex: number;
  reason: "corrupted" | "timeout" | "duplicate" | "invalid";
}

export interface ChunkRetransmitMessage {
  type: ChunkMessageType.CHUNK_RETRANSMIT;
  requestId: string;
  fileId: string;
  chunkIndex: number;
  retryCount: number;
}

export interface ChunkCompleteMessage {
  type: ChunkMessageType.CHUNK_COMPLETE;
  fileId: string;
  totalChunks: number;
  fileHash: string;
  fileSize: number;
}

export interface ChunkCancelMessage {
  type: ChunkMessageType.CHUNK_CANCEL;
  requestId: string;
  fileId: string;
  reason: string;
}

export interface ChunkStatusMessage {
  type: ChunkMessageType.CHUNK_STATUS;
  fileId: string;
  receivedChunks: number[];
  missingChunks: number[];
  progress: number;
}

export interface ChunkTransferMetadata {
  requestId: string;
  fileId: string;
  chunkIndex: number;
  size: number;
  startTime: number;
  endTime?: number;
  retries: number;
  success: boolean;
  peerId?: string;
}