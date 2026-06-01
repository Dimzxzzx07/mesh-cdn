import { WebSocket } from "ws";

export class ConnectionManager {
  private connections: Map<string, PeerConnection>;

  constructor() {
    this.connections = new Map();
  }

  public addConnection(ws: WebSocket, peerId: string, roomId: string): PeerConnection {
    const connection: PeerConnection = {
      ws,
      peerId,
      roomId,
      connectedAt: Date.now(),
      lastHeartbeat: Date.now(),
      messageCount: 0
    };
    
    this.connections.set(peerId, connection);
    return connection;
  }

  public removeConnection(peerId: string): void {
    this.connections.delete(peerId);
  }

  public getConnection(peerId: string): PeerConnection | undefined {
    return this.connections.get(peerId);
  }

  public getAllConnections(): PeerConnection[] {
    return Array.from(this.connections.values());
  }

  public getConnectionsInRoom(roomId: string): PeerConnection[] {
    return Array.from(this.connections.values()).filter(conn => conn.roomId === roomId);
  }

  public updateHeartbeat(peerId: string): void {
    const conn = this.connections.get(peerId);
    if (conn) {
      conn.lastHeartbeat = Date.now();
    }
  }

  public incrementMessageCount(peerId: string): void {
    const conn = this.connections.get(peerId);
    if (conn) {
      conn.messageCount++;
    }
  }

  public getConnectionCount(): number {
    return this.connections.size;
  }

  public cleanupStaleConnections(timeoutMs: number = 60000): number {
    const now = Date.now();
    let removed = 0;
    
    for (const [peerId, conn] of this.connections.entries()) {
      if (now - conn.lastHeartbeat > timeoutMs) {
        conn.ws.close(1000, "Heartbeat timeout");
        this.connections.delete(peerId);
        removed++;
      }
    }
    
    return removed;
  }

  public broadcastToRoom(roomId: string, excludePeerId: string, message: any): void {
    const connections = this.getConnectionsInRoom(roomId);
    const messageStr = JSON.stringify(message);
    
    for (const conn of connections) {
      if (conn.peerId !== excludePeerId && conn.ws.readyState === 1) {
        conn.ws.send(messageStr);
      }
    }
  }

  public sendToPeer(peerId: string, message: any): boolean {
    const conn = this.connections.get(peerId);
    if (conn && conn.ws.readyState === 1) {
      conn.ws.send(JSON.stringify(message));
      return true;
    }
    return false;
  }
}

export interface PeerConnection {
  ws: WebSocket;
  peerId: string;
  roomId: string;
  connectedAt: number;
  lastHeartbeat: number;
  messageCount: number;
}