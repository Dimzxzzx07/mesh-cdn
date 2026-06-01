export { MeshCDN } from "./mesh-cdn";
export { Chunker } from "./utils/chunker";
export { Reassembler } from "./utils/reassembler";
export { ChunkValidator, FileTypeValidator } from "./utils/validator";
export { WorkerManager } from "./worker/worker-manager";

export interface MeshCDNConfig {
  signalingUrl: string;
  tracker?: boolean;
  maxPeers?: number;
  chunkSize?: number;
  encryptionEnabled?: boolean;
  compressionEnabled?: boolean;
  stunServers?: string[];
  turnServers?: any[];
  cacheSize?: number;
  cacheExpiry?: number;
  retryAttempts?: number;
  timeoutMs?: number;
  enableMetrics?: boolean;
  debugMode?: boolean;
  allowedFileTypes?: string[];
  maxFileSize?: number;
  integrityCheck?: boolean;
  poisoningProtection?: boolean;
  bandwidthLimit?: number;
  priorityStrategy?: "speed" | "availability" | "distance";
}

export const version = "1.0.0";

export async function initMeshCDN(config: MeshCDNConfig): Promise<MeshCDN> {
  const { MeshCDN } = await import("./mesh-cdn");
  const instance = new MeshCDN(config);
  await instance.initialize();
  return instance;
}
