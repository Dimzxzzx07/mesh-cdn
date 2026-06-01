export class MeshCDNError extends Error {
  public code: ErrorCode;
  public context?: Record<string, any>;
  public timestamp: number;

  constructor(code: ErrorCode, message: string, context?: Record<string, any>) {
    super(message);
    this.name = "MeshCDNError";
    this.code = code;
    this.context = context;
    this.timestamp = Date.now();
    
    Object.setPrototypeOf(this, MeshCDNError.prototype);
  }
}

export enum ErrorCode {
  CONNECTION_FAILED = "CONNECTION_FAILED",
  CONNECTION_TIMEOUT = "CONNECTION_TIMEOUT",
  CONNECTION_LOST = "CONNECTION_LOST",
  SIGNALING_ERROR = "SIGNALING_ERROR",
  PEER_NOT_FOUND = "PEER_NOT_FOUND",
  WEBRTC_NOT_SUPPORTED = "WEBRTC_NOT_SUPPORTED",
  WEBRTC_CONNECTION_FAILED = "WEBRTC_CONNECTION_FAILED",
  DATA_CHANNEL_FAILED = "DATA_CHANNEL_FAILED",
  ICE_FAILED = "ICE_FAILED",
  STORAGE_QUOTA_EXCEEDED = "STORAGE_QUOTA_EXCEEDED",
  STORAGE_NOT_AVAILABLE = "STORAGE_NOT_AVAILABLE",
  CHUNK_NOT_FOUND = "CHUNK_NOT_FOUND",
  CORRUPTED_DATA = "CORRUPTED_DATA",
  ENCRYPTION_FAILED = "ENCRYPTION_FAILED",
  DECRYPTION_FAILED = "DECRYPTION_FAILED",
  INTEGRITY_CHECK_FAILED = "INTEGRITY_CHECK_FAILED",
  NETWORK_ERROR = "NETWORK_ERROR",
  BANDWIDTH_EXCEEDED = "BANDWIDTH_EXCEEDED",
  RATE_LIMITED = "RATE_LIMITED",
  INVALID_CONFIG = "INVALID_CONFIG",
  INVALID_MESSAGE = "INVALID_MESSAGE",
  INVALID_CHUNK = "INVALID_CHUNK",
  POISONING_DETECTED = "POISONING_DETECTED",
  BLACKLISTED_PEER = "BLACKLISTED_PEER",
  INTERNAL_ERROR = "INTERNAL_ERROR",
  NOT_INITIALIZED = "NOT_INITIALIZED",
  ALREADY_INITIALIZED = "ALREADY_INITIALIZED",
  OPERATION_CANCELLED = "OPERATION_CANCELLED",
  TIMEOUT = "TIMEOUT"
}

export function isRetryableError(error: MeshCDNError): boolean {
  const retryableCodes = [
    ErrorCode.CONNECTION_FAILED,
    ErrorCode.CONNECTION_TIMEOUT,
    ErrorCode.CONNECTION_LOST,
    ErrorCode.SIGNALING_ERROR,
    ErrorCode.NETWORK_ERROR,
    ErrorCode.TIMEOUT
  ];
  return retryableCodes.includes(error.code);
}

export function getUserFriendlyMessage(error: MeshCDNError): string {
  const messages: Record<ErrorCode, string> = {
    [ErrorCode.CONNECTION_FAILED]: "Unable to connect to the network",
    [ErrorCode.CONNECTION_TIMEOUT]: "Connection timed out",
    [ErrorCode.CONNECTION_LOST]: "Connection lost",
    [ErrorCode.SIGNALING_ERROR]: "Signaling server error",
    [ErrorCode.PEER_NOT_FOUND]: "Peer not found",
    [ErrorCode.WEBRTC_NOT_SUPPORTED]: "WebRTC is not supported in this browser",
    [ErrorCode.WEBRTC_CONNECTION_FAILED]: "Failed to establish peer connection",
    [ErrorCode.DATA_CHANNEL_FAILED]: "Data channel failed",
    [ErrorCode.ICE_FAILED]: "ICE negotiation failed",
    [ErrorCode.STORAGE_QUOTA_EXCEEDED]: "Storage quota exceeded",
    [ErrorCode.STORAGE_NOT_AVAILABLE]: "Storage not available",
    [ErrorCode.CHUNK_NOT_FOUND]: "Requested chunk not found",
    [ErrorCode.CORRUPTED_DATA]: "Data is corrupted",
    [ErrorCode.ENCRYPTION_FAILED]: "Encryption failed",
    [ErrorCode.DECRYPTION_FAILED]: "Decryption failed",
    [ErrorCode.INTEGRITY_CHECK_FAILED]: "Integrity check failed",
    [ErrorCode.NETWORK_ERROR]: "Network error occurred",
    [ErrorCode.BANDWIDTH_EXCEEDED]: "Bandwidth limit exceeded",
    [ErrorCode.RATE_LIMITED]: "Rate limited",
    [ErrorCode.INVALID_CONFIG]: "Invalid configuration",
    [ErrorCode.INVALID_MESSAGE]: "Invalid message format",
    [ErrorCode.INVALID_CHUNK]: "Invalid chunk data",
    [ErrorCode.POISONING_DETECTED]: "Malicious data detected",
    [ErrorCode.BLACKLISTED_PEER]: "Peer is blacklisted",
    [ErrorCode.INTERNAL_ERROR]: "Internal error",
    [ErrorCode.NOT_INITIALIZED]: "Component not initialized",
    [ErrorCode.ALREADY_INITIALIZED]: "Already initialized",
    [ErrorCode.OPERATION_CANCELLED]: "Operation cancelled",
    [ErrorCode.TIMEOUT]: "Operation timed out"
  };
  
  return messages[error.code] || "Unknown error occurred";
}

export function wrapError(error: unknown, code: ErrorCode, context?: Record<string, any>): MeshCDNError {
  if (error instanceof MeshCDNError) return error;
  
  const message = error instanceof Error ? error.message : String(error);
  return new MeshCDNError(code, message, context);
}