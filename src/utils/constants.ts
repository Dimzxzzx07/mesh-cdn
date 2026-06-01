export const PROTOCOL_VERSION = "1.0.0";
export const MAX_PEERS_DEFAULT = 10;
export const MIN_PEERS = 1;
export const MAX_PEERS_MAX = 50;
export const CHUNK_SIZE_DEFAULT = 16384;
export const CHUNK_SIZE_MIN = 1024;
export const CHUNK_SIZE_MAX = 65536;
export const CACHE_SIZE_DEFAULT = 500 * 1024 * 1024;
export const CACHE_SIZE_MIN = 1 * 1024 * 1024;
export const CACHE_SIZE_MAX = 1024 * 1024 * 1024;
export const CACHE_EXPIRY_DEFAULT = 7 * 24 * 60 * 60 * 1000;
export const FILE_SIZE_MAX_DEFAULT = 100 * 1024 * 1024;
export const BANDWIDTH_LIMIT_DEFAULT = 10 * 1024 * 1024;
export const RETRY_ATTEMPTS_DEFAULT = 3;
export const TIMEOUT_DEFAULT = 30000;
export const HEARTBEAT_INTERVAL = 30000;
export const RECONNECT_DELAY = 1000;
export const MAX_RECONNECT_ATTEMPTS = 10;

export const SIGNALING_MESSAGE_TYPES = {
  REGISTER: "register",
  SIGNAL: "signal",
  ANNOUNCE_FILE: "announce_file",
  ANNOUNCE_CHUNKS: "announce_chunks",
  GET_PEERS: "get_peers",
  PEERS: "peers",
  PEER_JOINED: "peer_joined",
  PEER_LEFT: "peer_left",
  PING: "ping",
  PONG: "pong",
  ERROR: "error"
} as const;

export const PEER_MESSAGE_TYPES = {
  HANDSHAKE: 0x01,
  HANDSHAKE_ACK: 0x02,
  CHUNK_REQUEST: 0x10,
  CHUNK_RESPONSE: 0x11,
  CHUNK_DATA: 0x12,
  CHUNK_ACK: 0x13,
  CHUNK_NACK: 0x14
} as const;

export const FILE_EXTENSIONS = {
  JPG: ["jpg", "jpeg"],
  PNG: ["png"],
  WEBP: ["webp"],
  MP4: ["mp4"],
  GIF: ["gif"],
  SVG: ["svg"]
} as const;

export const MIME_TYPES = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "video/mp4": ["mp4"],
  "image/gif": ["gif"],
  "image/svg+xml": ["svg"]
} as const;

export const WEBRTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" }
  ],
  iceCandidatePoolSize: 10,
  bundlePolicy: "max-bundle",
  rtcpMuxPolicy: "require"
};

export const STORAGE_NAMES = {
  FILES: "files",
  CHUNKS: "chunks",
  MANIFEST: "manifest",
  METADATA: "metadata",
  QUEUE: "queue"
} as const;

export const EVENT_TYPES = {
  PEER_CONNECTED: "peerConnected",
  PEER_DISCONNECTED: "peerDisconnected",
  CHUNK_RECEIVED: "chunkReceived",
  CHUNK_SENT: "chunkSent",
  FILE_COMPLETE: "fileComplete",
  NETWORK_CHANGE: "networkChange",
  STORAGE_UPDATE: "storageUpdate",
  ERROR: "error"
} as const;

export const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  NONE: 4
} as const;

export const DEFAULT_STUN_SERVERS = [
  "stun:stun.l.google.com:19302",
  "stun:stun1.l.google.com:19302",
  "stun:stun2.l.google.com:19302",
  "stun:stun3.l.google.com:19302",
  "stun:stun4.l.google.com:19302"
];

export const MALICIOUS_PATTERNS = [
  /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
  /javascript:/gi,
  /onload\s*=/gi,
  /onerror\s*=/gi,
  /eval\s*\(/gi,
  /document\.write\s*\(/gi,
  /\.innerHTML\s*=/gi,
  /__proto__/gi,
  /constructor/gi,
  /<iframe/gi,
  /data:text\/html/gi
];