export interface PeerConnectionConfig {
  peerId: string;
  initiator: boolean;
  iceServers: RTCIceServer[];
  iceCandidatePoolSize: number;
  bundlePolicy: RTCBundlePolicy;
  rtcpMuxPolicy: RTCRtcpMuxPolicy;
  channelConfig: DataChannelConfig;
}

export interface DataChannelConfig {
  label: string;
  ordered: boolean;
  maxRetransmits?: number;
  maxPacketLifeTime?: number;
  negotiated: boolean;
  id?: number;
  protocol: string;
}

export interface SignalingMessage {
  type: string;
  from?: string;
  to?: string;
  payload?: any;
  timestamp: number;
}

export interface NetworkMetrics {
  rtt: number;
  jitter: number;
  packetLoss: number;
  bandwidth: number;
  connectionType: string;
  localAddress: string;
  remoteAddress: string;
  iceState: RTCIceConnectionState;
  signalingState: RTCSignalingState;
  dataChannelState: RTCDataChannelState;
}

export interface IceCandidate {
  candidate: string;
  sdpMid: string;
  sdpMLineIndex: number;
  usernameFragment: string;
}

export interface SessionDescription {
  type: RTCSdpType;
  sdp: string;
}

export interface NetworkTopology {
  nodes: Map<string, TopologyNode>;
  edges: Map<string, TopologyEdge>;
  clusters: Map<string, string[]>;
  superPeers: string[];
}

export interface TopologyNode {
  id: string;
  degree: number;
  bandwidth: number;
  latency: number;
  position?: { x: number; y: number };
  metadata: Record<string, any>;
}

export interface TopologyEdge {
  source: string;
  target: string;
  weight: number;
  latency: number;
  bandwidth: number;
  lastUpdated: number;
}

export interface BandwidthStats {
  downlink: number;
  uplink: number;
  rtt: number;
  timestamp: number;
  effectiveType: "slow-2g" | "2g" | "3g" | "4g";
  saveData: boolean;
}

export interface ConnectionQuality {
  peerId: string;
  score: number;
  latency: number;
  bandwidth: number;
  stability: number;
  lastUpdate: number;
}

export interface NatInfo {
  type: "full-cone" | "restricted-cone" | "port-restricted-cone" | "symmetric" | "unknown";
  publicIp: string;
  privateIp: string;
  canHairpin: boolean;
  supportsTcp: boolean;
}