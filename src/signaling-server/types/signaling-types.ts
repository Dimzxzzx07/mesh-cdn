export interface SignalingMessage {
  type: string;
  timestamp?: number;
  [key: string]: any;
}

export interface RegisterMessage extends SignalingMessage {
  type: "register";
  peerId: string;
  roomId: string;
  capabilities?: PeerCapabilities;
}

export interface SignalMessage extends SignalingMessage {
  type: "signal";
  fromPeerId?: string;
  targetPeerId: string;
  signalData: any;
}

export interface AnnounceFileMessage extends SignalingMessage {
  type: "announce_file";
  peerId?: string;
  fileId: string;
  totalChunks: number;
  fileHash: string;
}

export interface AnnounceChunksMessage extends SignalingMessage {
  type: "announce_chunks";
  peerId?: string;
  fileId: string;
  chunkIds: number[];
}

export interface GetPeersMessage extends SignalingMessage {
  type: "get_peers";
}

export interface PeersResponse extends SignalingMessage {
  type: "peers";
  peers: string[];
}

export interface PeerJoinedMessage extends SignalingMessage {
  type: "peer_joined";
  peerId: string;
}

export interface PeerLeftMessage extends SignalingMessage {
  type: "peer_left";
  peerId: string;
}

export interface PingMessage extends SignalingMessage {
  type: "ping";
}

export interface PongMessage extends SignalingMessage {
  type: "pong";
}

export interface ErrorMessage extends SignalingMessage {
  type: "error";
  code: number;
  message: string;
}

export interface PeerCapabilities {
  maxPeers: number;
  chunkSize: number;
  supportedFormats: string[];
  encryption: boolean;
  compression: boolean;
}

export interface SignalingServerConfig {
  port: number;
  host: string;
  ssl: boolean;
  sslKey?: string;
  sslCert?: string;
  maxConnections: number;
  heartbeatInterval: number;
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  messageLimit: {
    perSecond: number;
    perMinute: number;
  };
}

export interface PeerConnection {
  ws: WebSocket;
  peerId: string;
  roomId: string;
  connectedAt: number;
  lastHeartbeat: number;
  messageCount: number;
  ip?: string;
  userAgent?: string;
}

export interface Room {
  id: string;
  peers: Map<string, PeerConnection>;
  createdAt: number;
  messageHistory: SignalingMessage[];
}

export interface SignalingStats {
  totalConnections: number;
  totalRooms: number;
  totalMessages: number;
  uptime: number;
  activeRooms: number;
  averageRoomSize: number;
}