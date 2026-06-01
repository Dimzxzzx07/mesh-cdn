import SimplePeer from "simple-peer";
import { EventEmitter } from "events";
import { PeerInfo } from "../../../types/config-types";

export class PeerManager extends EventEmitter {
  private peers: Map<string, SimplePeer>;
  private peerInfo: Map<string, PeerInfo>;
  private maxPeers: number;
  private connectionQueue: string[];
  
  constructor(maxPeers: number = 10) {
    super();
    this.peers = new Map();
    this.peerInfo = new Map();
    this.maxPeers = maxPeers;
    this.connectionQueue = [];
  }
  
  public createPeer(peerId: string, initiator: boolean = false, stream?: MediaStream): SimplePeer {
    const config: RTCConfiguration = {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        {
          urls: "turn:turn.meshcdn.com:3478",
          username: "meshcdn",
          credential: "secureturn2024"
        }
      ],
      iceCandidatePoolSize: 10,
      bundlePolicy: "max-bundle",
      rtcpMuxPolicy: "require"
    };
    
    const peer = new SimplePeer({
      initiator: initiator,
      config: config,
      channelConfig: {
        ordered: true,
        maxRetransmits: 3,
        maxPacketLifeTime: 10000
      },
      channelName: "mesh-cdn-data",
      trickle: true,
      stream: stream
    });
    
    this.peers.set(peerId, peer);
    this.peerInfo.set(peerId, {
      peerId: peerId,
      connection: peer,
      latency: 0,
      lastSeen: Date.now(),
      bandwidth: 0,
      files: new Set(),
      chunks: new Map(),
      natType: "unknown"
    });
    
    this.setupPeerEvents(peerId, peer);
    
    return peer;
  }
  
  private setupPeerEvents(peerId: string, peer: SimplePeer): void {
    peer.on("connect", () => {
      const info = this.peerInfo.get(peerId);
      if (info) {
        info.lastSeen = Date.now();
        info.latency = this.measureLatency(peer);
      }
      this.emit("peerConnected", peerId);
    });
    
    peer.on("data", (data: ArrayBuffer) => {
      this.emit("data", peerId, new Uint8Array(data));
    });
    
    peer.on("error", (err: Error) => {
      this.emit("error", peerId, err);
      this.removePeer(peerId);
    });
    
    peer.on("close", () => {
      this.emit("peerDisconnected", peerId);
      this.removePeer(peerId);
    });
    
    peer.on("signal", (signalData: any) => {
      this.emit("signal", peerId, signalData);
    });
  }
  
  public removePeer(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.destroy();
      this.peers.delete(peerId);
      this.peerInfo.delete(peerId);
    }
    
    if (this.connectionQueue.length > 0 && this.peers.size < this.maxPeers) {
      const nextPeerId = this.connectionQueue.shift();
      if (nextPeerId) {
        this.createPeer(nextPeerId, true);
      }
    }
  }
  
  public getPeer(peerId: string): SimplePeer | undefined {
    return this.peers.get(peerId);
  }
  
  public getPeerInfo(peerId: string): PeerInfo | undefined {
    return this.peerInfo.get(peerId);
  }
  
  public getAllPeers(): PeerInfo[] {
    return Array.from(this.peerInfo.values());
  }
  
  public getPeerCount(): number {
    return this.peers.size;
  }
  
  public isFull(): boolean {
    return this.peers.size >= this.maxPeers;
  }
  
  private measureLatency(peer: SimplePeer): number {
    const start = Date.now();
    peer.send(JSON.stringify({ type: "ping", timestamp: start }));
    return Date.now() - start;
  }
  
  public async getConnectionQuality(peerId: string): Promise<number> {
    const info = this.peerInfo.get(peerId);
    if (!info) {
      return 0;
    }
    
    const latencyScore = Math.max(0, 100 - info.latency);
    const bandwidthScore = Math.min(100, info.bandwidth / 1000000);
    
    return (latencyScore * 0.6 + bandwidthScore * 0.4);
  }
  
  public updateBandwidth(peerId: string, bytesPerSecond: number): void {
    const info = this.peerInfo.get(peerId);
    if (info) {
      info.bandwidth = bytesPerSecond;
      info.lastSeen = Date.now();
    }
  }
  
  public async signalPeer(peerId: string, signalData: any): Promise<void> {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.signal(signalData);
    }
  }
  
  public broadcast(data: Uint8Array, excludePeerId?: string): void {
    for (const [peerId, peer] of this.peers.entries()) {
      if (peerId !== excludePeerId && peer.connected) {
        peer.send(data);
      }
    }
  }
  
  public sendToPeer(peerId: string, data: Uint8Array): boolean {
    const peer = this.peers.get(peerId);
    if (peer && peer.connected) {
      peer.send(data);
      return true;
    }
    return false;
  }
  
  public optimizeTopology(): void {
    const peers = this.getAllPeers();
    peers.sort((a, b) => b.bandwidth - a.bandwidth);
    
    const keepPeers = peers.slice(0, this.maxPeers);
    const removePeers = peers.slice(this.maxPeers);
    
    for (const peer of removePeers) {
      this.removePeer(peer.peerId);
    }
  }
}