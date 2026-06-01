import { MeshTopologyManager } from "../core/network/webrtc/mesh-topology";
import { PeerManager } from "../core/network/webrtc/peer-manager";
import { SignalingClient } from "../core/network/webrtc/signaling-client";
import { IndexedDBManager } from "../core/storage/indexed-db";
import { EncryptionManager } from "../core/crypto/encryption";
import { IntegrityVerifier } from "../core/crypto/integrity";
import { MeshCDNConfig } from "../types/config-types";

export class MeshCDN {
  private config: MeshCDNConfig;
  private peerManager: PeerManager;
  private signalingClient: SignalingClient | null;
  private dbManager: IndexedDBManager;
  private encryptionManager: EncryptionManager;
  private integrityVerifier: IntegrityVerifier;
  private topologyManager: MeshTopologyManager;
  private peerId: string;
  private swRegistration: ServiceWorkerRegistration | null;
  
  constructor(config: MeshCDNConfig) {
    this.config = {
      signalingUrl: config.signalingUrl,
      tracker: config.tracker ?? true,
      maxPeers: config.maxPeers ?? 10,
      chunkSize: config.chunkSize ?? 16384,
      encryptionEnabled: config.encryptionEnabled ?? true,
      compressionEnabled: config.compressionEnabled ?? true,
      stunServers: config.stunServers ?? ["stun:stun.l.google.com:19302"],
      turnServers: config.turnServers ?? [],
      cacheSize: config.cacheSize ?? 500 * 1024 * 1024,
      cacheExpiry: config.cacheExpiry ?? 7 * 24 * 60 * 60 * 1000,
      retryAttempts: config.retryAttempts ?? 3,
      timeoutMs: config.timeoutMs ?? 30000,
      enableMetrics: config.enableMetrics ?? true,
      debugMode: config.debugMode ?? false,
      allowedFileTypes: config.allowedFileTypes ?? ["jpg", "jpeg", "png", "webp", "mp4"],
      maxFileSize: config.maxFileSize ?? 100 * 1024 * 1024,
      integrityCheck: config.integrityCheck ?? true,
      poisoningProtection: config.poisoningProtection ?? true,
      bandwidthLimit: config.bandwidthLimit ?? 10 * 1024 * 1024,
      priorityStrategy: config.priorityStrategy ?? "speed"
    };
    
    this.peerId = this.generatePeerId();
    this.peerManager = new PeerManager(this.config.maxPeers);
    this.dbManager = new IndexedDBManager("MeshCDN", 1);
    this.encryptionManager = new EncryptionManager();
    this.integrityVerifier = new IntegrityVerifier();
    this.topologyManager = new MeshTopologyManager(this.config.maxPeers);
    this.swRegistration = null;
    this.signalingClient = null;
  }
  
  private generatePeerId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  }
  
  public async initialize(): Promise<void> {
    await this.dbManager.open();
    await this.dbManager.deleteExpiredFiles();
  }
  
  public async registerServiceWorker(swUrl?: string): Promise<void> {
    if ("serviceWorker" in navigator) {
      try {
        this.swRegistration = await navigator.serviceWorker.register(swUrl || "/mesh-worker.js");
      } catch (error) {
        console.error("Service Worker registration failed:", error);
      }
    }
  }
  
  public getMetrics(): any {
    return {
      peersConnected: this.peerManager.getPeerCount(),
      chunksCached: 0,
      totalBytesCached: 0,
      cacheHitRate: 0,
      averageLatency: 0,
      totalBandwidthSaved: 0,
      uptime: 0
    };
  }
  
  public on(event: string, callback: Function): void {
    // Event emitter implementation
  }
  
  public async destroy(): Promise<void> {
    if (this.signalingClient) {
      this.signalingClient.disconnect();
    }
    this.dbManager.close();
  }
}
