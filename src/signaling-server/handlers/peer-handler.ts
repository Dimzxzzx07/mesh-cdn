export class PeerHandler {
  private peers: Map<string, PeerInfo>;
  private rooms: Map<string, Set<string>>;

  constructor() {
    this.peers = new Map();
    this.rooms = new Map();
  }

  public registerPeer(peerId: string, roomId: string, metadata: any): void {
    this.peers.set(peerId, {
      peerId,
      roomId,
      metadata,
      registeredAt: Date.now(),
      lastSeen: Date.now(),
      files: new Set(),
      chunks: new Map()
    });
    
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
    }
    
    this.rooms.get(roomId)!.add(peerId);
  }

  public unregisterPeer(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      const room = this.rooms.get(peer.roomId);
      if (room) {
        room.delete(peerId);
        if (room.size === 0) {
          this.rooms.delete(peer.roomId);
        }
      }
      this.peers.delete(peerId);
    }
  }

  public getPeer(peerId: string): PeerInfo | undefined {
    return this.peers.get(peerId);
  }

  public getPeersInRoom(roomId: string): PeerInfo[] {
    const peerIds = this.rooms.get(roomId);
    if (!peerIds) return [];
    
    return Array.from(peerIds)
      .map(id => this.peers.get(id))
      .filter((p): p is PeerInfo => p !== undefined);
  }

  public getPeerIdsInRoom(roomId: string): string[] {
    const peerIds = this.rooms.get(roomId);
    return peerIds ? Array.from(peerIds) : [];
  }

  public updatePeerMetadata(peerId: string, metadata: any): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.metadata = { ...peer.metadata, ...metadata };
      peer.lastSeen = Date.now();
    }
  }

  public announceFile(peerId: string, fileId: string, fileInfo: any): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.files.add(fileId);
    }
  }

  public announceChunks(peerId: string, fileId: string, chunkIds: number[]): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      if (!peer.chunks.has(fileId)) {
        peer.chunks.set(fileId, new Set());
      }
      const chunkSet = peer.chunks.get(fileId)!;
      chunkIds.forEach(id => chunkSet.add(id));
    }
  }

  public findPeersWithFile(fileId: string, roomId?: string): PeerInfo[] {
    const result: PeerInfo[] = [];
    
    for (const peer of this.peers.values()) {
      if (roomId && peer.roomId !== roomId) continue;
      if (peer.files.has(fileId)) {
        result.push(peer);
      }
    }
    
    return result;
  }

  public findPeersWithChunk(fileId: string, chunkId: number, roomId?: string): PeerInfo[] {
    const result: PeerInfo[] = [];
    
    for (const peer of this.peers.values()) {
      if (roomId && peer.roomId !== roomId) continue;
      const chunks = peer.chunks.get(fileId);
      if (chunks && chunks.has(chunkId)) {
        result.push(peer);
      }
    }
    
    return result;
  }

  public getPeerCount(): number {
    return this.peers.size;
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  public cleanupInactivePeers(timeoutMs: number = 120000): number {
    const now = Date.now();
    let removed = 0;
    
    for (const [peerId, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > timeoutMs) {
        this.unregisterPeer(peerId);
        removed++;
      }
    }
    
    return removed;
  }
}

export interface PeerInfo {
  peerId: string;
  roomId: string;
  metadata: any;
  registeredAt: number;
  lastSeen: number;
  files: Set<string>;
  chunks: Map<string, Set<number>>;
}