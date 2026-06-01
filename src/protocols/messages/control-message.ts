export enum ControlMessageType {
  CONTROL_READY = 0x20,
  CONTROL_BUSY = 0x21,
  CONTROL_ERROR = 0x22,
  CONTROL_SHUTDOWN = 0x23,
  CONTROL_RECONFIGURE = 0x24,
  CONTROL_STATS = 0x25,
  CONTROL_RESET = 0x26,
  CONTROL_PAUSE = 0x27,
  CONTROL_RESUME = 0x28,
  CONTROL_SYNC = 0x29,
  CONTROL_SYNC_ACK = 0x2A
}

export interface ControlReadyMessage {
  type: ControlMessageType.CONTROL_READY;
  peerId: string;
  timestamp: number;
  ready: boolean;
}

export interface ControlBusyMessage {
  type: ControlMessageType.CONTROL_BUSY;
  peerId: string;
  reason: "cpu" | "memory" | "bandwidth" | "connections";
  estimatedWaitMs: number;
}

export interface ControlErrorMessage {
  type: ControlMessageType.CONTROL_ERROR;
  code: number;
  message: string;
  details?: any;
}

export interface ControlShutdownMessage {
  type: ControlMessageType.CONTROL_SHUTDOWN;
  peerId: string;
  reason: string;
  rejoinAfter?: number;
}

export interface ControlReconfigureMessage {
  type: ControlMessageType.CONTROL_RECONFIGURE;
  config: {
    maxPeers?: number;
    chunkSize?: number;
    bandwidthLimit?: number;
    encryptionEnabled?: boolean;
  };
  version: number;
}

export interface ControlStatsMessage {
  type: ControlMessageType.CONTROL_STATS;
  stats: {
    uptime: number;
    peersConnected: number;
    chunksSent: number;
    chunksReceived: number;
    bytesSent: number;
    bytesReceived: number;
    avgLatency: number;
    packetLoss: number;
  };
}

export interface ControlResetMessage {
  type: ControlMessageType.CONTROL_RESET;
  peerId: string;
  resetType: "soft" | "hard";
  reason: string;
}

export interface ControlPauseMessage {
  type: ControlMessageType.CONTROL_PAUSE;
  durationMs: number;
  reason: string;
}

export interface ControlResumeMessage {
  type: ControlMessageType.CONTROL_RESUME;
  sequence: number;
}

export interface ControlSyncMessage {
  type: ControlMessageType.CONTROL_SYNC;
  syncId: string;
  timestamp: number;
  state: any;
}

export interface ControlSyncAckMessage {
  type: ControlMessageType.CONTROL_SYNC_ACK;
  syncId: string;
  timestamp: number;
  status: "ok" | "conflict";
}