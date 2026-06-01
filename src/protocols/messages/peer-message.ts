export enum PeerMessageType {
  HANDSHAKE = 0x01,
  HANDSHAKE_ACK = 0x02,
  PEER_ANNOUNCE = 0x03,
  PEER_REQUEST = 0x04,
  PEER_LIST = 0x05,
  PEER_CONNECT = 0x06,
  PEER_DISCONNECT = 0x07,
  PEER_PING = 0x08,
  PEER_PONG = 0x09,
  PEER_CAPABILITIES = 0x0A
}

export interface PeerHandshakeMessage {
  type: PeerMessageType.HANDSHAKE;
  version: string;
  peerId: string;
  timestamp: number;
  capabilities: PeerCapabilities;
}

export interface PeerHandshakeAckMessage {
  type: PeerMessageType.HANDSHAKE_ACK;
  peerId: string;
  timestamp: number;
  accepted: boolean;
  reason?: string;
}

export interface PeerAnnounceMessage {
  type: PeerMessageType.PEER_ANNOUNCE;
  peerId: string;
  files: string[];
  chunks: Map<string, number[]>;
  bandwidth: number;
  location?: string;
}

export interface PeerRequestMessage {
  type: PeerMessageType.PEER_REQUEST;
  targetPeerId: string;
  requestType: "file" | "chunk" | "manifest";
  fileId?: string;
  chunkIndex?: number;
}

export interface PeerListMessage {
  type: PeerMessageType.PEER_LIST;
  peers: PeerInfo[];
  timestamp: number;
}

export interface PeerConnectMessage {
  type: PeerMessageType.PEER_CONNECT;
  peerId: string;
  signalData: any;
}

export interface PeerDisconnectMessage {
  type: PeerMessageType.PEER_DISCONNECT;
  peerId: string;
  reason: string;
}

export interface PeerPingMessage {
  type: PeerMessageType.PEER_PING;
  timestamp: number;
  sequence: number;
}

export interface PeerPongMessage {
  type: PeerMessageType.PEER_PONG;
  timestamp: number;
  sequence: number;
  rtt: number;
}

export interface PeerCapabilitiesMessage {
  type: PeerMessageType.PEER_CAPABILITIES;
  peerId: string;
  capabilities: PeerCapabilities;
}

export interface PeerCapabilities {
  maxPeers: number;
  chunkSize: number;
  supportedFormats: string[];
  encryption: boolean;
  compression: boolean;
  natType: string;
  bandwidth: number;
}

export interface PeerInfo {
  peerId: string;
  address?: string;
  port?: number;
  latency: number;
  bandwidth: number;
  lastSeen: number;
  capabilities: PeerCapabilities;
}