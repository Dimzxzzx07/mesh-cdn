export class FileHandler {
  private fileAnnouncements: Map<string, FileAnnouncement>;
  private chunkAnnouncements: Map<string, ChunkAnnouncement>;

  constructor() {
    this.fileAnnouncements = new Map();
    this.chunkAnnouncements = new Map();
  }

  public announceFile(peerId: string, roomId: string, fileId: string, fileInfo: any): void {
    const key = `${roomId}:${fileId}`;
    
    if (!this.fileAnnouncements.has(key)) {
      this.fileAnnouncements.set(key, {
        fileId,
        roomId,
        peers: new Set(),
        totalChunks: fileInfo.totalChunks,
        fileHash: fileInfo.fileHash,
        createdAt: Date.now()
      });
    }
    
    const announcement = this.fileAnnouncements.get(key)!;
    announcement.peers.add(peerId);
  }

  public announceChunks(peerId: string, roomId: string, fileId: string, chunkIds: number[]): void {
    const key = `${roomId}:${fileId}:${peerId}`;
    
    if (!this.chunkAnnouncements.has(key)) {
      this.chunkAnnouncements.set(key, {
        peerId,
        roomId,
        fileId,
        chunks: new Set(),
        announcedAt: Date.now()
      });
    }
    
    const announcement = this.chunkAnnouncements.get(key)!;
    chunkIds.forEach(id => announcement.chunks.add(id));
  }

  public getPeersWithFile(roomId: string, fileId: string): string[] {
    const key = `${roomId}:${fileId}`;
    const announcement = this.fileAnnouncements.get(key);
    return announcement ? Array.from(announcement.peers) : [];
  }

  public getPeersWithChunks(roomId: string, fileId: string, chunkIds: number[]): Map<string, number[]> {
    const result = new Map<string, number[]>();
    
    for (const [key, announcement] of this.chunkAnnouncements.entries()) {
      if (announcement.roomId === roomId && announcement.fileId === fileId) {
        const matchingChunks = chunkIds.filter(id => announcement.chunks.has(id));
        if (matchingChunks.length > 0) {
          result.set(announcement.peerId, matchingChunks);
        }
      }
    }
    
    return result;
  }

  public getAvailableChunks(roomId: string, fileId: string): Map<number, string[]> {
    const result = new Map<number, string[]>();
    
    for (const [key, announcement] of this.chunkAnnouncements.entries()) {
      if (announcement.roomId === roomId && announcement.fileId === fileId) {
        for (const chunkId of announcement.chunks) {
          if (!result.has(chunkId)) {
            result.set(chunkId, []);
          }
          result.get(chunkId)!.push(announcement.peerId);
        }
      }
    }
    
    return result;
  }

  public removePeerAnnouncements(peerId: string, roomId: string): void {
    for (const [key, announcement] of this.fileAnnouncements.entries()) {
      if (announcement.roomId === roomId) {
        announcement.peers.delete(peerId);
        if (announcement.peers.size === 0) {
          this.fileAnnouncements.delete(key);
        }
      }
    }
    
    for (const [key, announcement] of this.chunkAnnouncements.entries()) {
      if (announcement.peerId === peerId && announcement.roomId === roomId) {
        this.chunkAnnouncements.delete(key);
      }
    }
  }

  public getFileAnnouncement(roomId: string, fileId: string): FileAnnouncement | undefined {
    const key = `${roomId}:${fileId}`;
    return this.fileAnnouncements.get(key);
  }

  public getAllFileAnnouncements(): FileAnnouncement[] {
    return Array.from(this.fileAnnouncements.values());
  }

  public cleanupExpired(expiryMs: number = 3600000): number {
    const now = Date.now();
    let removed = 0;
    
    for (const [key, announcement] of this.fileAnnouncements.entries()) {
      if (now - announcement.createdAt > expiryMs) {
        this.fileAnnouncements.delete(key);
        removed++;
      }
    }
    
    for (const [key, announcement] of this.chunkAnnouncements.entries()) {
      if (now - announcement.announcedAt > expiryMs) {
        this.chunkAnnouncements.delete(key);
        removed++;
      }
    }
    
    return removed;
  }
}

export interface FileAnnouncement {
  fileId: string;
  roomId: string;
  peers: Set<string>;
  totalChunks: number;
  fileHash: string;
  createdAt: number;
}

export interface ChunkAnnouncement {
  peerId: string;
  roomId: string;
  fileId: string;
  chunks: Set<number>;
  announcedAt: number;
}