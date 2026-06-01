export class RoomManager {
  private rooms: Map<string, Map<string, any>>;
  private fileAnnouncements: Map<string, Map<string, any>>;
  private chunkAnnouncements: Map<string, Map<string, any>>;
  
  constructor() {
    this.rooms = new Map();
    this.fileAnnouncements = new Map();
    this.chunkAnnouncements = new Map();
  }
  
  public addClient(roomId: string, client: any): void {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Map());
    }
    
    const room = this.rooms.get(roomId)!;
    room.set(client.peerId, client);
  }
  
  public removeClient(roomId: string, peerId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.delete(peerId);
      
      if (room.size === 0) {
        this.rooms.delete(roomId);
        this.fileAnnouncements.delete(roomId);
        this.chunkAnnouncements.delete(roomId);
      }
    }
  }
  
  public getClient(peerId: string): any | null {
    for (const room of this.rooms.values()) {
      const client = room.get(peerId);
      if (client) {
        return client;
      }
    }
    return null;
  }
  
  public getClientsInRoom(roomId: string): any[] {
    const room = this.rooms.get(roomId);
    return room ? Array.from(room.values()) : [];
  }
  
  public getPeersInRoom(roomId: string): string[] {
    const room = this.rooms.get(roomId);
    return room ? Array.from(room.keys()) : [];
  }
  
  public updateClientMetadata(roomId: string, peerId: string, metadata: any): void {
    const room = this.rooms.get(roomId);
    if (room) {
      const client = room.get(peerId);
      if (client) {
        client.metadata = metadata;
      }
    }
  }
  
  public announceFile(roomId: string, peerId: string, fileInfo: any): void {
    if (!this.fileAnnouncements.has(roomId)) {
      this.fileAnnouncements.set(roomId, new Map());
    }
    
    const files = this.fileAnnouncements.get(roomId)!;
    if (!files.has(fileInfo.fileId)) {
      files.set(fileInfo.fileId, new Set());
    }
    
    const peers = files.get(fileInfo.fileId)!;
    peers.add(peerId);
  }
  
  public announceChunks(roomId: string, peerId: string, chunkInfo: any): void {
    if (!this.chunkAnnouncements.has(roomId)) {
      this.chunkAnnouncements.set(roomId, new Map());
    }
    
    const chunks = this.chunkAnnouncements.get(roomId)!;
    const key = `${chunkInfo.fileId}`;
    
    if (!chunks.has(key)) {
      chunks.set(key, new Map());
    }
    
    const peerChunks = chunks.get(key)!;
    peerChunks.set(peerId, chunkInfo.chunkIds);
  }
  
  public getPeersWithFile(roomId: string, fileId: string): string[] {
    const files = this.fileAnnouncements.get(roomId);
    if (files && files.has(fileId)) {
      return Array.from(files.get(fileId)!);
    }
    return [];
  }
  
  public getPeersWithChunks(roomId: string, fileId: string, chunkIds: number[]): Map<string, number[]> {
    const result = new Map<string, number[]>();
    const chunks = this.chunkAnnouncements.get(roomId);
    
    if (chunks && chunks.has(fileId)) {
      const peerChunks = chunks.get(fileId)!;
      
      for (const [peerId, chunksList] of peerChunks.entries()) {
        const matchingChunks = chunkIds.filter(chunkId => chunksList.includes(chunkId));
        if (matchingChunks.length > 0) {
          result.set(peerId, matchingChunks);
        }
      }
    }
    
    return result;
  }
  
  public getAllRooms(): string[] {
    return Array.from(this.rooms.keys());
  }
  
  public getRoomSize(roomId: string): number {
    const room = this.rooms.get(roomId);
    return room ? room.size : 0;
  }
  
  public cleanup(): void {
    const now = Date.now();
    
    for (const [roomId, room] of this.rooms.entries()) {
      for (const [peerId, client] of room.entries()) {
        if (now - client.lastHeartbeat > 120000) {
          room.delete(peerId);
        }
      }
      
      if (room.size === 0) {
        this.rooms.delete(roomId);
        this.fileAnnouncements.delete(roomId);
        this.chunkAnnouncements.delete(roomId);
      }
    }
  }
}