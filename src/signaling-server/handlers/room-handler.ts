import { WebSocket } from "ws";

export class RoomHandler {
  private rooms: Map<string, Room>;
  private roomMessages: Map<string, MessageHistory>;

  constructor() {
    this.rooms = new Map();
    this.roomMessages = new Map();
  }

  public addToRoom(roomId: string, peerId: string, connection: any): void {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        id: roomId,
        peers: new Map(),
        createdAt: Date.now(),
        metadata: {}
      });
    }
    
    const room = this.rooms.get(roomId)!;
    room.peers.set(peerId, connection);
  }

  public removeFromRoom(roomId: string, peerId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.peers.delete(peerId);
      
      if (room.peers.size === 0) {
        this.rooms.delete(roomId);
        this.roomMessages.delete(roomId);
      }
    }
  }

  public getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  public getPeersInRoom(roomId: string): string[] {
    const room = this.rooms.get(roomId);
    return room ? Array.from(room.peers.keys()) : [];
  }

  public getRoomSize(roomId: string): number {
    const room = this.rooms.get(roomId);
    return room ? room.peers.size : 0;
  }

  public broadcastToRoom(roomId: string, excludePeerId: string, message: any): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    const messageStr = JSON.stringify(message);
    
    for (const [peerId, connection] of room.peers.entries()) {
      if (peerId !== excludePeerId && connection.ws.readyState === 1) {
        connection.ws.send(messageStr);
      }
    }
  }

  public broadcastPeerJoined(roomId: string, peerId: string): void {
    this.broadcastToRoom(roomId, peerId, {
      type: "peer_joined",
      peerId: peerId,
      timestamp: Date.now()
    });
  }

  public broadcastPeerLeft(roomId: string, peerId: string): void {
    this.broadcastToRoom(roomId, peerId, {
      type: "peer_left",
      peerId: peerId,
      timestamp: Date.now()
    });
  }

  public forwardSignal(roomId: string, fromPeerId: string, targetPeerId: string, signalData: any): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    const targetConnection = room.peers.get(targetPeerId);
    if (targetConnection && targetConnection.ws.readyState === 1) {
      targetConnection.ws.send(JSON.stringify({
        type: "signal",
        fromPeerId: fromPeerId,
        signalData: signalData
      }));
    }
  }

  public announceFile(roomId: string, peerId: string, fileInfo: any): void {
    this.broadcastToRoom(roomId, peerId, {
      type: "file_announce",
      peerId: peerId,
      fileId: fileInfo.fileId,
      totalChunks: fileInfo.totalChunks,
      timestamp: Date.now()
    });
  }

  public announceChunks(roomId: string, peerId: string, chunkInfo: any): void {
    this.broadcastToRoom(roomId, peerId, {
      type: "chunk_announce",
      peerId: peerId,
      fileId: chunkInfo.fileId,
      chunkIds: chunkInfo.chunkIds,
      timestamp: Date.now()
    });
  }

  public storeMessage(roomId: string, message: any): void {
    if (!this.roomMessages.has(roomId)) {
      this.roomMessages.set(roomId, {
        messages: [],
        maxSize: 100
      });
    }
    
    const history = this.roomMessages.get(roomId)!;
    history.messages.push({
      ...message,
      timestamp: Date.now()
    });
    
    while (history.messages.length > history.maxSize) {
      history.messages.shift();
    }
  }

  public getMessageHistory(roomId: string, limit: number = 50): any[] {
    const history = this.roomMessages.get(roomId);
    return history ? history.messages.slice(-limit) : [];
  }

  public getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }

  public getRoomStats(): RoomStats {
    let totalPeers = 0;
    let oldestRoom = Infinity;
    let newestRoom = 0;
    
    for (const room of this.rooms.values()) {
      totalPeers += room.peers.size;
      oldestRoom = Math.min(oldestRoom, room.createdAt);
      newestRoom = Math.max(newestRoom, room.createdAt);
    }
    
    return {
      roomCount: this.rooms.size,
      totalPeers,
      averagePeersPerRoom: this.rooms.size > 0 ? totalPeers / this.rooms.size : 0,
      oldestRoomAge: oldestRoom !== Infinity ? Date.now() - oldestRoom : 0,
      newestRoomAge: newestRoom !== 0 ? Date.now() - newestRoom : 0
    };
  }
}

export interface Room {
  id: string;
  peers: Map<string, any>;
  createdAt: number;
  metadata: Record<string, any>;
}

export interface MessageHistory {
  messages: any[];
  maxSize: number;
}

export interface RoomStats {
  roomCount: number;
  totalPeers: number;
  averagePeersPerRoom: number;
  oldestRoomAge: number;
  newestRoomAge: number;
}